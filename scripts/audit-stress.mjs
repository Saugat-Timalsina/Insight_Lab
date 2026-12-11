import { chromium, expect } from "@playwright/test";
import { mkdir, writeFile, readFile } from "node:fs/promises";
const browser = await chromium.launch(),
  report = {
    date: "2026-12-10",
    browser: browser.version(),
    scope:
      "Supplemental numeric-control maxima and 80-entry journal stress; UI automation and debounce included, main-page CPU emulation only.",
    runs: [],
  };
await mkdir("work/audit", { recursive: true });
try {
  for (const rate of [1, 4]) {
    const page = await browser.newPage({
        viewport: { width: 1440, height: 1000 },
        reducedMotion: "reduce",
      }),
      cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate });
    await page.addInitScript(() => {
      window.auditStress = [];
      const Native = Worker;
      window.Worker = class extends Native {
        constructor(...a) {
          super(...a);
          this.start = performance.now();
          this.addEventListener("message", (e) => {
            if (e.data.result)
              window.auditStress.push({
                id: e.data.result.config?.id,
                ms: performance.now() - this.start,
                error: e.data.error ?? null,
              });
          });
        }
        postMessage(m, ...a) {
          this.start = performance.now();
          return super.postMessage(m, ...a);
        }
      };
    });
    const run = { cpuRate: rate, experiments: [] };
    report.runs.push(run);
    await page.goto("http://127.0.0.1:3002/bias-explorer", { waitUntil: "networkidle" });
    await expect(page.locator(".bias-run-status")).toHaveText("Results ready.");
    for (const title of [
      "Simpson’s paradox",
      "Sampling bias",
      "Confounding variables",
      "Correlation & causation",
      "Outlier sensitivity",
      "Misleading visualizations",
      "Missing-data bias",
      "P-hacking & multiple testing",
    ]) {
      await page
        .locator(".bias-library-card")
        .filter({ has: page.locator("strong", { hasText: title }) })
        .click();
      await expect(page.locator(".bias-run-status")).toHaveText("Results ready.");
      await page.locator("#bias-seed").fill("20261210");
      const controls = page.locator('[id^="bias-control-"]');
      for (const control of await controls.all()) {
        if (await control.evaluate((el) => el instanceof HTMLSelectElement))
          await control.selectOption(
            await control.evaluate((el) => el.options[el.options.length - 1].value),
          );
        else
          await control.evaluate((el) => {
            if (!el.max) return;
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(
              el,
              el.max,
            );
            el.dispatchEvent(new Event("input", { bubbles: true }));
            el.dispatchEvent(new Event("change", { bubbles: true }));
          });
      }
      const parameters = await controls.evaluateAll((nodes) =>
          nodes.map((el) => ({ id: el.id, value: el.value, max: el.max ?? null })),
        ),
        samples = [];
      for (let i = 0; i < 3; i++) {
        const count = await page.evaluate(() => window.auditStress.length),
          start = performance.now();
        await page.getByRole("button", { name: "Replay same seed", exact: true }).click();
        await expect
          .poll(() => page.evaluate(() => window.auditStress.length))
          .toBeGreaterThan(count);
        await expect(page.locator(".bias-run-status")).toHaveText("Results ready.");
        samples.push(performance.now() - start);
      }
      run.experiments.push({ title, parameters, samples });
      console.log(JSON.stringify({ rate, title, samples }));
    }
    run.workerRecords = await page.evaluate(() => window.auditStress);
    await page.goto("http://127.0.0.1:3002/research-readiness");
    await page
      .getByRole("button", { name: "Open isolated synthetic project", exact: true })
      .click();
    const workspace = page.getByTestId("readiness-demo");
    await expect(workspace).toBeVisible();
    const initial = await workspace.locator(".readiness-journal-list article").count(),
      text = "Original Phase 8 bounded journal stress. ".repeat(60).slice(0, 2000),
      start = performance.now();
    for (let i = initial; i < 80; i++) {
      await workspace.getByLabel("Your journal entry", { exact: true }).fill(text);
      await workspace
        .getByRole("button", { name: "Add journal entry", exact: true })
        .click();
    }
    await expect(workspace.locator(".readiness-journal-list article")).toHaveCount(80);
    await expect(
      workspace.getByRole("button", { name: "Add journal entry", exact: true }),
    ).toBeDisabled();
    run.journal = {
      initial,
      final: 80,
      entryCharacters: 2000,
      fillWallMs: performance.now() - start,
    };
    const samples = [];
    for (let i = 0; i < 3; i++) {
      const start = performance.now();
      await workspace
        .getByRole("button", { name: "Generate report preview", exact: true })
        .click();
      await expect(workspace.getByTestId("readiness-report-preview")).toBeVisible();
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
      );
      samples.push(performance.now() - start);
    }
    run.journal.previewMs = samples;
    const event = page.waitForEvent("download"),
      downloadStart = performance.now();
    await workspace
      .getByRole("button", { name: "Download JSON report", exact: true })
      .click();
    const download = await event,
      raw = await readFile(await download.path(), "utf8");
    run.journal.export = {
      ms: performance.now() - downloadStart,
      bytes: Buffer.byteLength(raw),
    };
    const data = JSON.parse(raw);
    if (!raw.includes(text)) throw Error("Journal report lost text");
    run.journal.reportTopLevelKeys = Object.keys(data);
    if (rate === 1) {
      await page.setViewportSize({ width: 390, height: 1000 });
      await workspace.locator("#journal").scrollIntoViewIfNeeded();
      await page.screenshot({
        path: "docs/audit/evidence/screenshots/journal-cap-390.png",
      });
    }
    await page.close();
    await writeFile(
      "work/audit/independent-stress.json",
      JSON.stringify(report, null, 2) + "\n",
    );
  }
} finally {
  await browser.close();
  await writeFile(
    "work/audit/independent-stress.json",
    JSON.stringify(report, null, 2) + "\n",
  );
}
