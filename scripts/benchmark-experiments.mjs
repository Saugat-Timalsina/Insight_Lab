import { chromium, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import os from "node:os";
const browser = await chromium.launch(),
  base = "http://127.0.0.1:3002";
await mkdir("work", { recursive: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
  let workerUrl = "";
  page.on("worker", (w) => {
    workerUrl = w.url();
  });
  await page.goto(base + "/bias-explorer", { waitUntil: "networkidle" });
  await expect(page.locator(".bias-run-status")).toHaveText("Results ready.");
  const cases = [];
  for (const [id, title, parameters] of [
    [
      "simpson",
      "Simpson’s paradox",
      { n: 400, share: 50, separation: 4, slope: 1, noise: 2 },
    ],
    [
      "sampling",
      "Sampling bias",
      { method: "Unequal weights", n: 1000, weight: 0.25, gap: 60, trials: 400 },
    ],
    [
      "confounding",
      "Confounding variables",
      { n: 400, share: 50, delta: 6, gamma: 10, beta: 2, noiseX: 3, noiseY: 3 },
    ],
    [
      "causation",
      "Correlation & causation",
      { n: 400, model: "Direct effect", a: 3, noise: 3, dose: 3 },
    ],
    [
      "outlier",
      "Outlier sensitivity",
      { n: 200, slope: 2, noise: 2, included: "Included", x: 20, y: 30 },
    ],
    [
      "misleading",
      "Misleading visualizations",
      {
        mode: "Histogram bins",
        baseline: 95,
        span: 200,
        bins: 30,
        order: "Alphabetical",
        cut: 60,
      },
    ],
    [
      "missing",
      "Missing-data bias",
      { mechanism: "MNAR", rate: 50, strength: 1, gap: 60 },
    ],
    [
      "multiple",
      "P-hacking & multiple testing",
      {
        tests: 200,
        alpha: 0.05,
        trials: 2000,
        dependence: "Independent",
        reporting: "All attempted tests",
      },
    ],
  ]) {
    const config = { id, seed: 20261209, parameters },
      samples = [];
    for (let rep = 0; rep < 3; rep++)
      samples.push(
        await page.evaluate(
          async ({ url, config }) => {
            const w = new Worker(url),
              gaps = [];
            let last = performance.now();
            const beat = setInterval(() => {
              const now = performance.now();
              gaps.push(now - last);
              last = now;
            }, 10);
            try {
              const start = performance.now(),
                data = await new Promise((resolve, reject) => {
                  const timeout = setTimeout(
                    () => reject(new Error("Benchmark timeout")),
                    10000,
                  );
                  w.onmessage = (e) => {
                    clearTimeout(timeout);
                    resolve(e.data);
                  };
                  w.onerror = () => reject(new Error("Worker failed"));
                  w.postMessage({ requestId: 1, config });
                });
              if (data.error) throw new Error(data.error);
              return {
                ms: performance.now() - start,
                maxHeartbeatGapMs: gaps.length ? Math.max(...gaps) : null,
                replyBytes: JSON.stringify(data).length,
                chartCount: data.result.charts.length,
              };
            } finally {
              clearInterval(beat);
              w.terminate();
            }
          },
          { url: workerUrl, config },
        ),
      );
    await page
      .locator(".bias-library-card")
      .filter({ has: page.locator("strong", { hasText: title }) })
      .click();
    await expect(page.locator(".bias-run-status")).toHaveText("Results ready.");
    // Apply the bounded worst-case controls through native input events, then await a completed run.
    for (const [key, value] of Object.entries(parameters)) {
      const control = page.locator("#bias-control-" + key);
      if (await control.evaluate((el) => el instanceof HTMLSelectElement))
        await control.selectOption(String(value));
      else
        await control.evaluate((el, value) => {
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(
            el,
            value,
          );
          el.dispatchEvent(new Event("input", { bubbles: true }));
          el.dispatchEvent(new Event("change", { bubbles: true }));
        }, String(value));
      await expect(control).toHaveValue(String(value));
    }
    await expect(page.locator(".bias-run-status")).toHaveText("Results ready.");
    await page.evaluate(() => {
      window.benchmarkGaps = [];
      let last = performance.now();
      window.benchmarkBeat = setInterval(() => {
        const now = performance.now();
        window.benchmarkGaps.push(now - last);
        last = now;
      }, 10);
    });
    const start = performance.now();
    await page.getByRole("button", { name: "Replay same seed", exact: true }).click();
    await expect(page.locator(".bias-run-status")).toHaveText("Results ready.");
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    const ui = await page.evaluate(() => {
      clearInterval(window.benchmarkBeat);
      return {
        maxHeartbeatGapMs: window.benchmarkGaps.length
          ? Math.max(...window.benchmarkGaps)
          : null,
        svgElements: document.querySelectorAll(".bias-chart-grid svg *").length,
      };
    });
    cases.push({
      id,
      config,
      samples,
      medianMs: samples.map((v) => v.ms).sort((a, b) => a - b)[1],
      ui: { ...ui, wallMs: performance.now() - start },
    });
  }
  await writeFile(
    "work/phase4-benchmarks.json",
    JSON.stringify(
      {
        date: "2026-12-09",
        hardware: {
          model: os.cpus()[0].model,
          memoryGiB: os.totalmem() / 2 ** 30,
          platform: os.platform(),
          release: os.release(),
          arch: os.arch(),
        },
        node: process.version,
        browser: browser.version(),
        cases,
      },
      null,
      2,
    ),
  );
  console.log(
    JSON.stringify(
      cases.map((c) => ({ id: c.id, medianMs: c.medianMs, ui: c.ui })),
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
