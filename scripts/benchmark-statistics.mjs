import { chromium, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import os from "node:os";
import {
  statisticalFixture,
  statisticalMethodIds,
  configureStatistics,
  runStatistics,
} from "./statistics-browser.mjs";
const browser = await chromium.launch(),
  cases = [],
  base = "http://127.0.0.1:3002";
await mkdir("work", { recursive: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
  let url = "",
    permutationInput = null;
  await page.addInitScript(() => {
    const original = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (message, options = []) {
      if (message.kind === "run") window.benchmarkInput = message.input;
      if (message.kind === "analysis-input") {
        const start = performance.now(),
          id = message.requestId;
        const capture = (e) => {
          if (e.data.kind === "analysis-input" && e.data.requestId === id) {
            window.benchmarkExtractionMs = performance.now() - start;
            this.removeEventListener("message", capture);
          }
        };
        this.addEventListener("message", capture);
      }
      return Reflect.apply(original, this, [message, options]);
    };
  });
  page.on("worker", (w) => {
    url = w.url();
  });
  await page.goto(base + "/statistics-lab", { waitUntil: "networkidle" });
  const csv = statisticalFixture(20000, 100, true);
  await page.getByLabel("Local CSV file", { exact: true }).setInputFiles({
    name: "original-synthetic-statistics-benchmark.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv),
  });
  await expect(page.getByLabel("Statistical method", { exact: true })).toBeVisible();
  async function measure(input) {
    const samples = [];
    for (let rep = 0; rep < 3; rep++)
      samples.push(
        await page.evaluate(
          async ({ url, input }) => {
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
                result = await new Promise((resolve, reject) => {
                  const timeout = setTimeout(
                    () => reject(new Error("Benchmark exceeded 10s")),
                    10000,
                  );
                  w.onmessage = (e) => {
                    clearTimeout(timeout);
                    if (e.data.kind === "error") reject(new Error(e.data.message));
                    else resolve(e.data.result);
                  };
                  w.postMessage({ kind: "run", requestId: 1, input });
                });
              if (result.unavailable || result.counts.included !== input.records.length)
                throw new Error("Unexpected result/count");
              return {
                ms: performance.now() - start,
                maxHeartbeatGapMs: gaps.length ? Math.max(...gaps) : null,
                replyCharacters: JSON.stringify(result).length,
                included: result.counts.included,
                procedure: result.reproducibility.procedure,
              };
            } finally {
              clearInterval(beat);
              w.terminate();
            }
          },
          { url, input },
        ),
      );
    return samples;
  }
  for (const method of statisticalMethodIds) {
    await configureStatistics(page, method);
    await runStatistics(page);
    const input = await page.evaluate(() => window.benchmarkInput);
    if (method === "spearman") permutationInput = structuredClone(input);
    const samples = await measure(input);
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
    await runStatistics(page);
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
        svgElements: document.querySelectorAll(".stats-charts svg *").length,
        sourceExtractionMs: window.benchmarkExtractionMs,
      };
    });
    const wallMs = performance.now() - start;
    const extraction = ui.sourceExtractionMs;
    const download = await page.evaluate(
      async ({ url, input }) => {
        const w = new Worker(url);
        let id = 0;
        const ask = (payload) =>
          new Promise((resolve, reject) => {
            const timeout = setTimeout(() => reject(new Error("Export timeout")), 10000);
            w.onmessage = (e) => {
              clearTimeout(timeout);
              if (e.data.kind === "error") reject(new Error(e.data.message));
              else resolve(e.data);
            };
            w.postMessage({ ...payload, requestId: ++id });
          });
        try {
          await ask({ kind: "run", input });
          const start = performance.now(),
            r = await ask({ kind: "export", format: "json" }),
            jsonMs = performance.now() - start,
            jsonCharacters = r.download.text.length,
            second = performance.now(),
            csv = await ask({ kind: "export", format: "csv" });
          return {
            jsonMs,
            jsonCharacters,
            csvMs: performance.now() - second,
            csvCharacters: csv.download.text.length,
          };
        } finally {
          w.terminate();
        }
      },
      { url, input },
    );
    cases.push({
      method,
      config: input.config,
      counts: input.counts,
      samples,
      medianMs: samples.map((s) => s.ms).sort((a, b) => a - b)[1],
      ui: { ...ui, wallMs },
      exports: download,
      sourceExtractionMs: extraction,
    });
  }
  permutationInput.records = permutationInput.records.slice(0, 500);
  permutationInput.counts = {
    total: 500,
    missing: 0,
    invalid: 0,
    filtered: 0,
    included: 500,
  };
  permutationInput.provenance.totalRows = 500;
  permutationInput.provenance.datasetId = "synthetic-500-pair-permutation-benchmark";
  const samples = await measure(permutationInput);
  cases.push({
    method: "spearman-permutation-500",
    config: permutationInput.config,
    counts: permutationInput.counts,
    samples,
    medianMs: samples.map((s) => s.ms).sort((a, b) => a - b)[1],
    ui: null,
    note: "Standalone original synthetic 500-pair workload to exercise 4,999 permutations; no UI filtering claim.",
  });
  await writeFile(
    "work/phase5-benchmarks.json",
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
        source: { rows: 20000, columns: 100, bytes: Buffer.byteLength(csv) },
        cases,
      },
      null,
      2,
    ),
  );
  console.log(
    JSON.stringify(
      cases.map((c) => ({
        method: c.method,
        medianMs: c.medianMs,
        ui: c.ui,
        exports: c.exports,
      })),
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
