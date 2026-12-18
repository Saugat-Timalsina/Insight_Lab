import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
async function loaded(page: Page, kind = "scatter") {
  await expect(page.getByTestId("chart-canvas")).toHaveAttribute("data-chart-kind", kind);
  await expect(page.getByTestId("chart-status")).toContainText("Chart ready");
}
async function selectChart(page: Page, kind: string) {
  await page
    .getByRole("combobox", { name: "Chart type", exact: true })
    .selectOption(kind);
  await page.getByRole("button", { name: "Build chart", exact: true }).click();
  await loaded(page, kind);
}
async function load(page: Page) {
  await page.goto("/visualization-studio");
  await page.getByRole("button", { name: "Load Community garden" }).click();
  await loaded(page);
}
async function download(page: Page, label: string) {
  const event = page.waitForEvent("download");
  await page.getByRole("button", { name: label, exact: true }).click();
  const file = await event,
    path = await file.path();
  expect(path).not.toBeNull();
  return { name: file.suggestedFilename(), data: await readFile(path!) };
}
test("all six charts render actual marks, configure methods and expose inspectable tables", async ({
  page,
}) => {
  await load(page);
  await expect(page.locator(".recharts-scatter-symbol").first()).toBeVisible();
  await page.getByLabel("Group variable (optional)").selectOption("c1");
  await page.getByRole("button", { name: "Build chart", exact: true }).click();
  await loaded(page);
  await expect(page.locator(".studio-legend")).toContainText("North");
  await selectChart(page, "histogram");
  await page.getByRole("spinbutton", { name: /Histogram bins/ }).fill("3");
  await page.getByRole("button", { name: "Build chart", exact: true }).click();
  await loaded(page, "histogram");
  await expect(page.locator(".visualization-table tbody tr")).toHaveCount(3);
  await selectChart(page, "bar");
  await expect(page.locator(".recharts-bar-rectangle").first()).toBeVisible();
  await page
    .getByRole("combobox", { name: "Aggregation", exact: true })
    .selectOption("mean");
  await page.getByRole("button", { name: "Build chart", exact: true }).click();
  await loaded(page, "bar");
  await expect(page.locator(".visualization-table thead")).toContainText("mean");
  await selectChart(page, "box");
  await expect(page.locator(".custom-plot rect")).toHaveCount(3);
  await expect(page.locator(".visualization-table thead")).toContainText("whisker");
  await selectChart(page, "line");
  await expect(page.locator(".recharts-line-curve")).toHaveAttribute("d", /M/);
  await expect(page.locator(".recharts-line-dots circle").first()).toBeVisible();
  await selectChart(page, "heatmap");
  await expect(page.locator(".custom-plot rect")).toHaveCount(4);
  await page
    .getByRole("button", { name: "Inspect visualization record 2", exact: true })
    .click();
  await expect(page.locator(".value-inspection")).toContainText("Complete pairs: 24");
  await page.getByRole("button", { name: "Reset settings", exact: true }).click();
  await loaded(page);
});
test("recommendations, labels, exports and reset work without another import", async ({
  page,
}) => {
  let workers = 0;
  page.on("worker", () => workers++);
  await load(page);
  expect(workers).toBe(1);
  await page.getByLabel("Analytical goal").selectOption("time");
  await page.getByText("Suggested charts and their limits", { exact: true }).click();
  await page.getByRole("button", { name: "Use Line chart", exact: true }).click();
  await loaded(page, "line");
  await page.getByText("Title and axis labels", { exact: true }).click();
  await page.getByLabel("Chart title", { exact: true }).fill("Water over time");
  await page.getByLabel("Y axis label (include units)").fill("Water (litres)");
  await expect(page.getByRole("button", { name: "Download SVG image" })).toBeDisabled();
  await page.getByRole("button", { name: "Build chart", exact: true }).click();
  await loaded(page, "line");
  await expect(page.locator("#chart-title")).toHaveText("Water over time");
  const svg = await download(page, "Download SVG image");
  expect(svg.name).toBe("insightlab-line.svg");
  expect(svg.data.toString()).toContain("Water over time");
  expect(svg.data.toString()).toContain("Water (litres)");
  const png = await download(page, "Download PNG image");
  expect(png.data.subarray(1, 4).toString()).toBe("PNG");
  expect(png.data.readUInt32BE(16)).toBe(1000);
  expect(png.data.readUInt32BE(20)).toBe(690);
  const csv = await download(page, "Download visualization CSV");
  expect(csv.data.toString()).toContain('"Contributing observations"');
  const json = await download(page, "Download methodology JSON"),
    method = JSON.parse(json.data.toString());
  expect(method.configuration.kind).toBe("line");
  expect(method.counts.eligible).toBe(24);
  expect(method.title).toBe("Water over time");
  expect(workers).toBe(1);
  await page.getByRole("link", { name: "Review in Dataset Doctor" }).click();
  await expect(page.getByTestId("row-count")).toHaveText("24");
  await page
    .getByRole("link", { name: "Open Visualization Studio", exact: true })
    .click();
  await expect(page.getByTestId("chart-canvas")).toBeVisible();
  expect(workers).toBe(1);
  await page.getByRole("button", { name: "Clear session", exact: true }).click();
  await page.getByRole("button", { name: "Confirm clear session", exact: true }).click();
  await expect(page.getByTestId("chart-canvas")).toHaveCount(0);
  await expect(
    page.getByText("Bring the same data, ask another question."),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("chart-canvas")).toHaveCount(0);
});
test("explicit categories and time aggregation prevent silently misleading charts", async ({
  page,
}) => {
  await page.goto("/visualization-studio");
  const csv =
    "category,value,date\n" +
    Array.from({ length: 24 }, (_, i) => `G${i},${i + 1},2026-01-01`).join("\n");
  await page.getByLabel("Local CSV file", { exact: true }).setInputFiles({
    name: "groups.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv),
  });
  await expect(page.getByTestId("chart-canvas")).toBeVisible();
  await page
    .getByRole("combobox", { name: "Chart type", exact: true })
    .selectOption("bar");
  await page.getByRole("button", { name: "Build chart", exact: true }).click();
  await expect(page.locator(".chart-unavailable")).toContainText("Too many categories");
  await page.getByLabel("Find categories", { exact: true }).fill("G23");
  await page.locator(".category-options input").check();
  await page.getByRole("button", { name: "Build chart", exact: true }).click();
  await loaded(page, "bar");
  await expect(page.getByTestId("chart-count-eligible")).toHaveText("1");
  await expect(page.getByTestId("chart-count-filtered")).toHaveText("23");
  await page
    .getByRole("combobox", { name: "Chart type", exact: true })
    .selectOption("line");
  await page.getByRole("button", { name: "Build chart", exact: true }).click();
  await expect(page.locator(".chart-unavailable")).toContainText("explicit mean or sum");
  await page
    .getByRole("combobox", { name: "Aggregation", exact: true })
    .selectOption("mean");
  await page.getByRole("button", { name: "Build chart", exact: true }).click();
  await loaded(page, "line");
  await expect(page.locator(".visualization-table tbody")).toContainText("12.5");
});
test("display sampling keeps full counts, numeric exports and source data intact", async ({
  page,
}) => {
  await page.goto("/visualization-studio");
  const csv =
    "x,y\n" + Array.from({ length: 20000 }, (_, i) => `${i},${i * 2}`).join("\n");
  await page
    .getByLabel("Local CSV file", { exact: true })
    .setInputFiles({ name: "large.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
  await loaded(page);
  await expect(page.getByTestId("chart-count-eligible")).toHaveText("20,000");
  await expect(page.getByTestId("chart-count-displayed")).toHaveText("1,000");
  await expect(page.getByTestId("dense-scatter-path")).toHaveCount(1);
  expect(
    (await page.getByTestId("dense-scatter-path").getAttribute("d"))!.match(/M/g),
  ).toHaveLength(1000);
  expect(await page.locator('[data-testid="chart-canvas"] svg *').count()).toBeLessThan(
    80,
  );
  await expect(page.locator(".visualization-table tbody tr")).toHaveCount(20);
  await page.getByRole("button", { name: "Next values", exact: true }).click();
  await expect(page.locator(".visualization-table tbody tr").first()).toContainText("21");
  const csvFile = await download(page, "Download visualization CSV");
  expect(csvFile.data.toString().split("\r\n")).toHaveLength(20002);
  await page.getByRole("link", { name: "Review in Dataset Doctor" }).click();
  await expect(page.getByTestId("row-count")).toHaveText("20,000");
  await expect(page.locator(".preview-scroll tbody tr").first()).toContainText("0");
});
test("replacement, cancellation and stale chart replies preserve coherent accepted state", async ({
  page,
}) => {
  await load(page);
  await page.evaluate(() => {
    const original = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (
      this: Worker,
      message: unknown,
      options: Transferable[] | StructuredSerializeOptions = [],
    ) {
      const send = () => Reflect.apply(original, this, [message, options]);
      if (
        typeof message === "object" &&
        message !== null &&
        "kind" in message &&
        message.kind === "chart" &&
        "spec" in message &&
        (message.spec as { kind: string }).kind === "histogram"
      ) {
        this.addEventListener("message", (e) => {
          if (e.data.kind === "chart" && e.data.model.spec.kind === "histogram")
            (window as Window & { studioStaleReturned?: boolean }).studioStaleReturned =
              true;
        });
        setTimeout(send, 650);
      } else send();
    };
  });
  await page
    .getByRole("combobox", { name: "Chart type", exact: true })
    .selectOption("histogram");
  await page.getByRole("button", { name: "Build chart", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Chart type", exact: true })
    .selectOption("box");
  await page.getByRole("button", { name: "Build chart", exact: true }).click();
  await loaded(page, "box");
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window as Window & { studioStaleReturned?: boolean }).studioStaleReturned ??
          false,
      ),
    )
    .toBe(true);
  await expect(page.getByTestId("chart-canvas")).toHaveAttribute(
    "data-chart-kind",
    "box",
  );
  await page.getByText("Choose or replace the dataset", { exact: true }).click();
  const workerUrl = page.workers()[0]!.url();
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(workerUrl, async (route) => {
    await gate;
    try {
      await route.continue();
    } catch {}
  });
  await page.getByLabel("Local CSV file", { exact: true }).setInputFiles({
    name: "pending.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("x,y\n1,2\n2,3\n3,4"),
  });
  const cancel = page.getByRole("button", { name: "Cancel processing", exact: true });
  await expect(cancel).toBeVisible();
  await cancel.click();
  await expect(page.locator(".studio-dataset")).toContainText("community-garden.csv");
  await expect(page.getByTestId("chart-canvas")).toHaveAttribute(
    "data-chart-kind",
    "box",
  );
  release();
  await page.unroute(workerUrl);
  await page.getByRole("button", { name: "Restart last file", exact: true }).click();
  await expect(page.locator(".studio-dataset")).toContainText("pending.csv");
  await loaded(page);
  await page.getByText("Choose or replace the dataset", { exact: true }).click();
  await page.getByLabel("Local CSV file", { exact: true }).setInputFiles({
    name: "bad.csv",
    mimeType: "text/csv",
    buffer: Buffer.from('x,y\n1,"broken'),
  });
  await expect(page.locator(".dataset-error")).toBeVisible();
  await expect(page.locator(".studio-dataset")).toContainText("pending.csv");
  await expect(page.getByTestId("chart-count-total")).toHaveText("3");
});
test("chart and export canaries never reach requests, storage, logs or executable markup", async ({
  page,
}) => {
  const token = "STUDIO_PRIVATE_94751",
    requests: string[] = [],
    logs: string[] = [],
    sockets: string[] = [];
  page.on("request", (r) =>
    requests.push(r.url() + JSON.stringify(r.headers()) + (r.postData() ?? "")),
  );
  page.on("console", (m) => logs.push(m.text()));
  page.on("websocket", (s) => sockets.push(s.url()));
  await page.goto("/visualization-studio");
  const csv = `=HEADER_${token},y,group\n1,2,=${token}\n2,4,=${token}\n3,6,<img src=x onerror=window.studioInjected=true>\n4,8,<img src=x onerror=window.studioInjected=true>`;
  await page.getByLabel("Local CSV file", { exact: true }).setInputFiles({
    name: token + ".csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv),
  });
  await loaded(page);
  await page.getByLabel("Group variable (optional)").selectOption("c2");
  await page.getByText("Title and axis labels", { exact: true }).click();
  await page.getByLabel("Chart title", { exact: true }).fill(`<script>${token}</script>`);
  await page.getByRole("button", { name: "Build chart", exact: true }).click();
  await loaded(page);
  await expect(page.locator(".studio-page img")).toHaveCount(0);
  const out = await download(page, "Download visualization CSV"),
    text = out.data.toString();
  expect(text).toContain(`"'=HEADER_${token}"`);
  expect(text).toContain(`"'=${token}"`);
  const svg = await download(page, "Download SVG image");
  expect(svg.data.toString()).not.toContain("<script>");
  expect(svg.data.toString()).not.toContain("<img");
  const json = await download(page, "Download methodology JSON");
  expect(JSON.parse(json.data.toString()).counts.eligible).toBe(4);
  await download(page, "Download PNG image");
  expect(requests.some((s) => s.includes(token))).toBe(false);
  expect(logs.some((s) => s.includes(token))).toBe(false);
  expect(sockets).toEqual([]);
  expect(
    await page.evaluate(async () => ({
      local: localStorage.length,
      session: sessionStorage.length,
      cookies: document.cookie,
      indexed: (await indexedDB.databases()).length,
      injected: (window as Window & { studioInjected?: boolean }).studioInjected ?? false,
    })),
  ).toEqual({ local: 0, session: 0, cookies: "", indexed: 0, injected: false });
});
test("each chart has accessible desktop/mobile values and responsive controls", async ({
  page,
}) => {
  test.setTimeout(180000);
  await load(page);
  for (const kind of ["scatter", "histogram", "bar", "box", "line", "heatmap"]) {
    await selectChart(page, kind);
    for (const width of [1440, 320]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      ).toBe(true);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(results.violations).toEqual([]);
    }
  }
  await page
    .getByRole("button", { name: "Inspect visualization record 1", exact: true })
    .focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".value-inspection")).toContainText("Pearson r");
});
for (const [kind, expectedRows] of Object.entries({
  scatter: 24,
  histogram: 10,
  bar: 3,
  box: 3,
  line: 24,
  heatmap: 4,
})) {
  test(`${kind} exports a valid self-contained image and complete visualization data`, async ({
    page,
  }) => {
    await load(page);
    await selectChart(page, kind);
    const svg = await download(page, "Download SVG image"),
      xml = svg.data.toString();
    expect(
      await page.evaluate((text) => {
        const doc = new DOMParser().parseFromString(text, "image/svg+xml");
        return {
          errors: doc.querySelectorAll("parsererror").length,
          unsafe: doc.querySelectorAll("script,image,foreignObject,use").length,
        };
      }, xml),
    ).toEqual({ errors: 0, unsafe: 0 });
    expect(xml).toContain("Synthetic fictional data");
    expect(xml).not.toMatch(/(?:x|y|width|height|cx|cy)="(?:NaN|Infinity|-Infinity)"/);
    const csv = await download(page, "Download visualization CSV");
    expect(csv.data.toString().split("\r\n")).toHaveLength(expectedRows + 2);
    const method = JSON.parse(
      (await download(page, "Download methodology JSON")).data.toString(),
    );
    expect(method.chartType).toBe(kind);
    expect(method.sourceKind).toBe("synthetic");
    expect(method.counts.eligible).toBe(24);
    expect(method.variables.length).toBeGreaterThan(0);
    expect(
      method.variables.every((v: { id: string; name: string }) => v.id && v.name),
    ).toBe(true);
  });
}
