import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
const csv =
  "unit,group,before,after,category,response\n" +
  Array.from(
    { length: 48 },
    (_, i) =>
      `u${i + 1},${["A", "B", "C"][i % 3]},${(i % 7) + 1},${2 * ((i % 7) + 1) + (i % 3) - 1},${i % 2 ? "Left" : "Right"},${Math.floor(i / 2) % 2 ? "Yes" : "No"}`,
  ).join("\n");
const methods = [
  "descriptive",
  "pearson",
  "spearman",
  "regression",
  "welch",
  "paired",
  "anova",
  "chi-square",
];
async function load(page: Page, text = csv, name = "statistics.csv") {
  await page.goto("/statistics-lab");
  await page
    .getByLabel("Local CSV file", { exact: true })
    .setInputFiles({ name, mimeType: "text/csv", buffer: Buffer.from(text) });
  await expect(page.getByLabel("Statistical method", { exact: true })).toBeVisible();
}
async function confirm(page: Page, method: string) {
  await page.getByLabel("Study design", { exact: true }).selectOption("observational");
  await page
    .getByLabel("Independence between units", { exact: true })
    .selectOption("independent");
  await page.getByLabel("Sampling approach", { exact: true }).selectOption("probability");
  if (["welch", "anova", "paired"].includes(method))
    await page
      .getByLabel("Comparison structure", { exact: true })
      .selectOption(method === "paired" ? "paired" : "independent");
  for (const c of await page.locator(".stats-confirmations input").all()) await c.check();
}
async function configure(page: Page, method: string) {
  await page.getByLabel("Statistical method", { exact: true }).selectOption(method);
  if (method === "chi-square") {
    await page.getByLabel("Row category", { exact: true }).selectOption("c4");
    await page.getByLabel("Column category", { exact: true }).selectOption("c5");
  } else {
    await page.getByLabel("X measurement", { exact: true }).selectOption("c2");
    if (["pearson", "spearman", "regression", "paired"].includes(method))
      await page.getByLabel("Y measurement", { exact: true }).selectOption("c3");
  }
  if (["welch", "anova"].includes(method)) {
    await page.getByLabel("Group variable", { exact: true }).selectOption("c1");
    for (const label of method === "welch" ? ["A", "B"] : ["A", "B", "C"]) {
      await page
        .locator(".stats-group-options label")
        .filter({ hasText: JSON.stringify(label) })
        .locator("input")
        .check();
    }
    if (method === "welch") {
      const c = page
        .locator(".stats-group-options label")
        .filter({ hasText: '"C"' })
        .locator("input");
      if ((await c.count()) && (await c.isChecked())) await c.uncheck();
    }
  }
  if (method === "paired")
    await page
      .getByLabel("Unique unit ID for pairing", { exact: true })
      .selectOption("c0");
  await confirm(page, method);
}
async function run(page: Page) {
  await page.getByRole("button", { name: "Run analysis", exact: true }).click();
  await expect(page.getByTestId("analysis-status")).toHaveText("Analysis ready.");
  await expect(page.locator(".stats-current")).toHaveText("Current applied results");
}
async function download(page: Page, format: string) {
  const event = page.waitForEvent("download");
  await page
    .getByRole("button", { name: `Download analysis ${format}`, exact: true })
    .click();
  const d = await event;
  return { name: d.suggestedFilename(), text: await readFile((await d.path())!, "utf8") };
}
test("all methods compute results, numerical records and charts from one accepted import", async ({
  page,
}) => {
  const loads: string[] = [];
  await page.addInitScript(() => {
    const original = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (
      message: unknown,
      options: Transferable[] | StructuredSerializeOptions = [],
    ) {
      if ((message as { kind?: string })?.kind === "load")
        console.debug("TEST_ONE_IMPORT");
      Reflect.apply(original, this, [message, options]);
    };
  });
  page.on("console", (m) => {
    if (m.text() === "TEST_ONE_IMPORT") loads.push(m.text());
  });
  await load(page);
  for (const method of methods) {
    await configure(page, method);
    await run(page);
    await expect(page.locator(".stats-unavailable")).toHaveCount(0);
    await expect(page.getByTestId("analysis-count-included")).toHaveText(
      method === "welch" ? "32" : "48",
    );
    await expect(page.locator(".stats-charts svg").first()).toBeVisible();
    if (method !== "descriptive")
      await expect(page.getByTestId("analysis-value-p")).not.toContainText("Unavailable");
  }
  expect(loads).toHaveLength(1);
  await page.getByRole("link", { name: "Review data quality", exact: true }).click();
  await expect(page.getByTestId("row-count")).toHaveText("48");
  await page
    .getByRole("link", { name: "Open Visualization Studio", exact: true })
    .click();
  await expect(page.getByTestId("chart-status")).toContainText("Chart ready");
  expect(loads).toHaveLength(1);
});
test("study-design gates are explicit; changed settings make exports stale; paging and replay work", async ({
  page,
}) => {
  await load(page);
  await page.getByLabel("Statistical method", { exact: true }).selectOption("regression");
  await run(page);
  await expect(page.getByTestId("analysis-value-slope")).not.toContainText("Unavailable");
  await expect(page.getByTestId("analysis-value-p")).toContainText("Confirm");
  await confirm(page, "regression");
  await expect(page.locator(".stats-stale")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Download analysis JSON" }),
  ).toBeDisabled();
  await run(page);
  await expect(page.getByTestId("analysis-value-p")).not.toContainText("Unavailable");
  await expect(
    page
      .locator(".stats-charts svg line")
      .filter({ has: page.locator("title", { hasText: "OLS fitted line" }) }),
  ).toHaveCount(1);
  const table = page
    .locator(".stats-table-block")
    .filter({ hasText: "Fitted values and residuals" });
  await expect(table.locator("tbody tr")).toHaveCount(20);
  await table.getByRole("button", { name: /Next rows/ }).click();
  await expect(table.locator("tbody tr").first()).toContainText("21");
  const first = await page.getByTestId("analysis-value-slope").innerText();
  await run(page);
  expect(await page.getByTestId("analysis-value-slope").innerText()).toBe(first);
  await page
    .getByLabel("Independence between units", { exact: true })
    .selectOption("clustered");
  await run(page);
  await expect(page.getByTestId("analysis-value-p")).toContainText("Independent units");
});
test("paired IDs, sparse categories, perfect fits and insufficient groups have safe states", async ({
  page,
}) => {
  await load(page, csv.replace("u2,", "u1,"));
  await configure(page, "paired");
  await page.getByRole("button", { name: "Run analysis", exact: true }).click();
  await expect(page.getByTestId("analysis-status")).toContainText("unique");
  await load(
    page,
    "unit,group,before,after,category,response\nu1,A,1,3,Left,Yes\nu2,A,2,5,Right,No\nu3,B,3,7,Left,Yes",
  );
  await configure(page, "regression");
  await run(page);
  await expect(page.getByTestId("analysis-value-slope")).toHaveText("2");
  await expect(page.getByTestId("analysis-value-p")).toContainText("Perfect");
  await configure(page, "chi-square");
  await run(page);
  await expect(page.getByTestId("analysis-value-p")).toContainText("below 5");
  await expect(page.locator(".stats-diagnostics")).toContainText("Sparse");
  await configure(page, "welch");
  await run(page);
  await expect(page.locator(".stats-unavailable")).toContainText("at least two");
});
for (const method of ["regression", "paired", "chi-square"])
  test(`${method} exports complete, transparent and formula-safe local records`, async ({
    page,
  }) => {
    await load(page);
    await configure(page, method);
    await run(page);
    const json = await download(page, "JSON"),
      r = JSON.parse(json.text);
    expect(r.schemaVersion).toBe("1.0");
    expect(r.config.method).toBe(method);
    expect(r.counts.included).toBe(48);
    expect(r.includedRows).toHaveLength(48);
    expect(r.provenance).not.toHaveProperty("name");
    expect(
      r.tables.every(
        (t: { rows: unknown[]; total: number }) => t.rows.length === t.total,
      ),
    ).toBe(true);
    const csvFile = await download(page, "CSV");
    expect(csvFile.text).toContain('"Configuration"');
    expect(csvFile.text).toContain('"Warnings and limitations"');
    expect(csvFile.text).not.toContain("statistics.csv");
  });
for (const width of [1440, 390, 320])
  test(`all statistical workflows pass accessibility and reflow at ${width}px`, async ({
    page,
  }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width, height: 1000 });
    await load(page);
    for (const method of methods) {
      await configure(page, method);
      await run(page);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      ).toBe(true);
      const scan = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(scan.violations).toEqual([]);
    }
  });
test("headers and categorical canaries stay inert and absent from network, logs and storage", async ({
  page,
  context,
}) => {
  const canary = "STAT_PRIVATE_7b</select><script>window.statsInjected=1</script>",
    observed: string[] = [],
    external: string[] = [];
  page.on("request", (r) => {
    observed.push(r.url() + JSON.stringify(r.headers()) + (r.postData() ?? ""));
    if (
      !r.url().startsWith("http://127.0.0.1:3100") &&
      !r.url().startsWith("blob:http://127.0.0.1:3100/")
    )
      external.push(r.url());
  });
  page.on("console", (m) => observed.push(m.text()));
  page.on("websocket", (w) => w.on("framesent", (f) => observed.push(String(f.payload))));
  await load(
    page,
    csv.replace("before,", `${canary},`).replaceAll(",A,", ",=HYPERLINK(1),"),
    "STAT_PRIVATE_7b.csv",
  );
  await configure(page, "regression");
  await run(page);
  await expect(page.locator(".stats-result")).toContainText("STAT_PRIVATE_7b");
  expect(await page.evaluate(() => "statsInjected" in window)).toBe(false);
  expect(observed.join(" ")).not.toContain("STAT_PRIVATE_7b");
  expect(external).toEqual([]);
  expect(
    await page.evaluate(async () => ({
      local: Object.keys(localStorage),
      session: Object.keys(sessionStorage),
      dbs: await indexedDB.databases(),
    })),
  ).toEqual({ local: [], session: [], dbs: [] });
  expect(await context.cookies()).toEqual([]);
  await page.reload();
  await expect(page.getByTestId("statistical-results")).toHaveCount(0);
});
test("native keyboard controls and related Bias lesson navigation preserve the session", async ({
  page,
  browserName,
}) => {
  await load(page);
  await page.getByLabel("Statistical method", { exact: true }).focus();
  await expect(page.getByLabel("Statistical method", { exact: true })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  if (browserName === "webkit") await page.keyboard.press("Enter");
  await configure(page, "welch");
  await run(page);
  await page
    .getByRole("link", { name: "Explore the related Bias Explorer lesson", exact: true })
    .focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#experiment-title")).toHaveText("Confounding variables");
  await page.getByRole("link", { name: "Return to Visualization Studio" }).click();
  await expect(page.getByTestId("chart-count-total")).toHaveText("48");
});
test("analysis cancellation and a genuinely delayed stale reply do not clear the dataset", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const Native = window.Worker;
    let delayed = false;
    Object.assign(window, {
      delayStatistics: () => {
        delayed = true;
      },
    });
    window.Worker = class extends Native {
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options);
        if (!delayed) return;
        delayed = false;
        this.addEventListener(
          "message",
          (e) => {
            if (e.data.kind !== "result") return;
            e.stopImmediatePropagation();
            Object.assign(window, { statReplyCaptured: true });
            setTimeout(() => {
              Object.assign(window, { statStaleReturned: true });
              this.dispatchEvent(new MessageEvent("message", { data: e.data }));
            }, 1500);
          },
          { once: true },
        );
      }
    };
  });
  await load(page);
  await configure(page, "regression");
  await page.evaluate(() =>
    (window as unknown as { delayStatistics: () => void }).delayStatistics(),
  );
  await page.getByRole("button", { name: "Run analysis", exact: true }).click();
  await expect.poll(() => page.evaluate(() => "statReplyCaptured" in window)).toBe(true);
  await page.getByRole("button", { name: "Cancel analysis", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("analysis-status")).toContainText("canceled");
  await page.getByLabel("Confidence level", { exact: true }).selectOption("0.99");
  await run(page);
  await expect.poll(() => page.evaluate(() => "statStaleReturned" in window)).toBe(true);
  await expect(page.locator(".stats-applied")).toContainText("99%");
  await expect(page.getByTestId("analysis-count-total")).toHaveText("48");
});
