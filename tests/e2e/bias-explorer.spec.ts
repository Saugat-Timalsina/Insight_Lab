import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { experiments } from "../../src/content/experiments";
async function ready(page: Page) {
  await expect(page.locator(".bias-run-status")).toHaveText("Results ready.");
  await expect(page.getByTestId("experiment-results")).toBeVisible();
}
async function choose(page: Page, title: string) {
  await page
    .locator(".bias-library-card")
    .filter({ has: page.locator("strong", { hasText: title }) })
    .click();
  await expect(page.locator("#experiment-title")).toHaveText(title);
  await ready(page);
}
async function changeRange(page: Page, key: string, value: string) {
  await page.locator(`#bias-control-${key}`).evaluate((el, v) => {
    const input = el as HTMLInputElement;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(
      input,
      v,
    );
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }, value);
  await ready(page);
}
test("all eight lessons run, change controls, replay exactly, reset and keep local notes", async ({
  page,
}) => {
  await page.goto("/bias-explorer");
  for (const d of experiments) {
    await choose(page, d.title);
    const prediction = page.locator("#bias-prediction");
    await prediction.fill("I predict a change.");
    const before = await page.getByTestId("experiment-results").innerText();
    await page.getByRole("button", { name: "Replay same seed", exact: true }).click();
    await ready(page);
    expect(await page.getByTestId("experiment-results").innerText()).toBe(before);
    await expect(prediction).toHaveValue("I predict a change.");
    const numeric = d.controls.find((c) => !c.options)!;
    await page.locator(`#bias-control-${numeric.key}`).focus();
    await page.keyboard.press("End");
    await expect(page.locator(`#bias-control-${numeric.key}`)).toHaveValue(
      String(numeric.max),
    );
    await ready(page);
    await expect(page.getByTestId("experiment-results")).not.toHaveText(before);
    await page.getByRole("button", { name: "Reset experiment", exact: true }).click();
    await ready(page);
    await expect(prediction).toHaveValue("");
    await expect(page.locator(`#bias-control-${numeric.key}`)).toHaveValue(
      String(numeric.initial),
    );
    expect(await page.getByTestId("experiment-results").innerText()).toBe(before);
    await page.locator("#bias-reflection").fill("Consider the design.");
  }
  await choose(page, experiments[0]!.title);
  await expect(page.locator("#bias-reflection")).toHaveValue("Consider the design.");
});
test("each specialized lesson exposes its scientific boundary and changing result", async ({
  page,
}) => {
  await page.goto("/bias-explorer");
  await ready(page);
  await expect(page.locator(".bias-observations")).toContainText("reverses");
  await choose(page, "Sampling bias");
  await page.getByLabel("Sampling method", { exact: true }).selectOption("Convenience");
  await changeRange(page, "n", "1000");
  await expect(page.locator(".bias-results")).toContainText("only 800 units");
  await choose(page, "Confounding variables");
  await changeRange(page, "noiseX", "0");
  await expect(page.locator(".bias-results")).toContainText("collinear");
  await choose(page, "Correlation & causation");
  await page.getByLabel("Causal model", { exact: true }).selectOption("Direct effect");
  await ready(page);
  await expect(page.locator(".bias-observations")).toContainText("paired effect of 4");
  await choose(page, "Outlier sensitivity");
  await page.getByLabel("Candidate point", { exact: true }).selectOption("Removed");
  await ready(page);
  await expect(page.locator(".bias-observations")).toContainText("candidate removed");
  await choose(page, "Misleading visualizations");
  for (const mode of [
    "Unequal scales",
    "Histogram bins",
    "Unordered line",
    "Selective observations",
    "Truncated bars",
  ]) {
    await page.getByLabel("Presentation lesson", { exact: true }).selectOption(mode);
    await ready(page);
    await expect(page.locator(".bias-chart-card")).toHaveCount(2);
  }
  await expect(page.locator(".bias-deliberate")).toContainText("Y starts at 90");
  await choose(page, "Missing-data bias");
  await changeRange(page, "rate", "100");
  await expect(page.locator(".bias-results")).toContainText(
    "No valid numeric observations",
  );
  await choose(page, "P-hacking & multiple testing");
  await page
    .getByLabel("Reporting choice", { exact: true })
    .selectOption("Only minimum p");
  await ready(page);
  await expect(
    page
      .locator(".bias-table-section")
      .filter({ hasText: "First generated family: reporting view" })
      .locator("tbody tr"),
  ).toHaveCount(1);
  await page
    .getByLabel("Test dependence", { exact: true })
    .selectOption("Perfectly shared");
  await ready(page);
  await expect(page.locator(".bias-observations")).toContainText(
    "independent-tests formula is not used",
  );
});
for (const width of [1440, 390, 320])
  test(`all eight accessible lessons reflow and expose numerical alternatives at ${width}px`, async ({
    page,
  }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/bias-explorer");
    for (const d of experiments) {
      await choose(page, d.title);
      for (const canvas of await page.locator('[data-chart-kind="bar"]').all())
        expect(await canvas.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(
          true,
        );
      await page.locator(".bias-chart-card details summary").first().click();
      await expect(
        page.locator(".bias-chart-card details[open] .bias-table"),
      ).toBeVisible();
      const scan = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(scan.violations).toEqual([]);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      ).toBe(true);
    }
  });
test("simulation reset and navigation preserve the accepted dataset without reparsing", async ({
  page,
}) => {
  const imports: string[] = [];
  await page.addInitScript(() => {
    const Native = window.Worker;
    window.Worker = class extends Native {
      postMessage(
        message: unknown,
        transfer: Transferable[] | StructuredSerializeOptions = [],
      ) {
        const m = message as { kind?: string };
        if (m?.kind === "load") console.debug("TEST_DATASET_IMPORT");
        if (Array.isArray(transfer)) super.postMessage(message, transfer);
        else super.postMessage(message, transfer);
      }
    };
  });
  page.on("console", (msg) => {
    if (msg.text() === "TEST_DATASET_IMPORT") imports.push(msg.text());
  });
  await page.goto("/visualization-studio");
  await page.getByRole("button", { name: "Load Community garden" }).click();
  await expect(page.getByTestId("chart-status")).toContainText("Chart ready");
  await page.getByText("Explore the lab", { exact: false }).first().click();
  await page
    .getByRole("link", { name: /Bias Explorer/ })
    .first()
    .click();
  await ready(page);
  for (const d of experiments) {
    await choose(page, d.title);
    await page.getByRole("button", { name: "Reset experiment", exact: true }).click();
    await ready(page);
  }
  await page.getByRole("link", { name: "Return to Visualization Studio" }).click();
  await expect(page.getByTestId("chart-status")).toContainText("Chart ready");
  await expect(page.getByTestId("chart-count-total")).toHaveText("24");
  expect(imports).toHaveLength(1);
});
test("notes remain inert and absent from network, console, workers and storage", async ({
  page,
  context,
}) => {
  const canary = "BIAS_PRIVATE_6a19_</textarea><script>window.biasInjected=1</script>",
    observed: string[] = [],
    workerPayloads: string[] = [];
  await page.addInitScript(() => {
    const Native = window.Worker;
    window.Worker = class extends Native {
      postMessage(
        message: unknown,
        transfer: Transferable[] | StructuredSerializeOptions = [],
      ) {
        console.debug("TEST_SIM_PAYLOAD", JSON.stringify(message));
        if (Array.isArray(transfer)) super.postMessage(message, transfer);
        else super.postMessage(message, transfer);
      }
    };
  });
  page.on("request", (r) =>
    observed.push(r.url() + JSON.stringify(r.headers()) + (r.postData() ?? "")),
  );
  page.on("console", (m) => {
    if (m.text().startsWith("TEST_SIM_PAYLOAD")) workerPayloads.push(m.text());
    else observed.push(m.text());
  });
  page.on("websocket", (s) => s.on("framesent", (f) => observed.push(String(f.payload))));
  await page.goto("/bias-explorer");
  await ready(page);
  await page.locator("#bias-prediction").fill(canary);
  await page.locator("#bias-reflection").fill(canary);
  await page.getByRole("button", { name: "Next seed", exact: true }).click();
  await ready(page);
  await page.getByRole("button", { name: "Replay same seed", exact: true }).click();
  await ready(page);
  expect(await page.evaluate(() => "biasInjected" in window)).toBe(false);
  expect(observed.join(" ")).not.toContain("BIAS_PRIVATE_6a19");
  expect(workerPayloads.join(" ")).not.toContain("BIAS_PRIVATE_6a19");
  expect(
    observed
      .filter((s) => /https?:/.test(s))
      .every((s) => s.startsWith("http://127.0.0.1:3100")),
  ).toBe(true);
  expect(
    await page.evaluate(async () => ({
      local: Object.keys(localStorage),
      session: Object.keys(sessionStorage),
      dbs: await indexedDB.databases(),
    })),
  ).toEqual({ local: [], session: [], dbs: [] });
  expect(await context.cookies()).toEqual([]);
  await page.reload();
  await expect(page.locator("#bias-prediction")).toHaveValue("");
});
test("seed validation, cancellation, stale replies and worker failure recover safely", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const Native = window.Worker;
    let delayNext = false;
    Object.assign(window, {
      delayBias: () => {
        delayNext = true;
      },
    });
    window.Worker = class extends Native {
      constructor(url: string | URL, opts?: WorkerOptions) {
        super(url, opts);
        if (!delayNext) return;
        delayNext = false;
        this.addEventListener(
          "message",
          (e) => {
            e.stopImmediatePropagation();
            Object.assign(window, { biasReplyCaptured: true });
            setTimeout(() => {
              Object.assign(window, { biasStaleReturned: true });
              this.dispatchEvent(new MessageEvent("message", { data: e.data }));
            }, 1500);
          },
          { once: true },
        );
      }
    };
  });
  await page.goto("/bias-explorer");
  await ready(page);
  await page.locator("#bias-seed").fill("0");
  await expect(page.locator("#bias-seed")).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator(".bias-applied")).toContainText("20261209");
  await page.evaluate(() => (window as unknown as { delayBias: () => void }).delayBias());
  await page.locator("#bias-seed").fill("123");
  await expect(page.getByRole("button", { name: "Cancel run" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => "biasReplyCaptured" in window)).toBe(true);
  await page.getByRole("button", { name: "Cancel run" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".bias-run-status")).toContainText("canceled");
  await page.locator("#bias-seed").fill("456");
  await ready(page);
  await expect(page.locator(".bias-applied")).toContainText("456");
  await expect.poll(() => page.evaluate(() => "biasStaleReturned" in window)).toBe(true);
  await expect(page.locator(".bias-applied")).toContainText("456");
  await page.evaluate(() => {
    const Native = window.Worker;
    window.Worker = class extends Native {
      constructor(url: string | URL, opts?: WorkerOptions) {
        super(url, opts);
        setTimeout(() => this.dispatchEvent(new ErrorEvent("error")), 0);
      }
    };
  });
  await page.getByRole("button", { name: "Replay same seed", exact: true }).click();
  await expect(page.locator(".bias-run-status")).toContainText("stopped");
  await page.reload();
  await ready(page);
});
