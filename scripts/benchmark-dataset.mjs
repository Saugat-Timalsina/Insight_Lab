import { chromium, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import os from "node:os";
function fixture(rows, columns, exactBytes = false) {
  const header = Array.from({ length: columns }, (_, i) => "c" + i).join(",") + "\n";
  const records = Array.from(
    { length: rows },
    (_, i) =>
      Array.from({ length: columns }, (_, j) =>
        j === 0
          ? String(i).padStart(6, "0") + "x".repeat(exactBytes ? 55 : 0)
          : String((i + j) % 10),
      ).join(",") + "\n",
  );
  let size =
    Buffer.byteLength(header) + records.reduce((n, s) => n + Buffer.byteLength(s), 0);
  if (exactBytes) {
    let extra = 5 * 1024 * 1024 - size;
    for (let i = 0; extra > 0; i++) {
      const amount = Math.min(extra, 9000);
      records[i] = "x".repeat(amount) + records[i];
      extra -= amount;
    }
  }
  return header + records.join("");
}
await mkdir("work", { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
await page.goto("http://127.0.0.1:3002/dataset-doctor", { waitUntil: "networkidle" });
const started = page.waitForEvent("worker");
await page.getByRole("button", { name: "Load Community garden" }).click();
const url = (await started).url();
await expect(page.getByTestId("row-count")).toHaveText("24");
const measurements = [];
for (const [rows, columns, exact] of [
  [100, 12, false],
  [1000, 12, false],
  [5000, 12, false],
  [10000, 12, false],
  [20000, 12, false],
  [20000, 100, true],
]) {
  const csv = fixture(rows, columns, exact);
  const samples = [];
  for (let repetition = 0; repetition < 3; repetition++) {
    const result = await page.evaluate(
      async ({ url, csv }) => {
        const file = new File([csv], "benchmark.csv", { type: "text/csv" });
        const w = new Worker(url);
        const start = performance.now();
        let ticks = 0,
          maxGap = 0,
          last = start;
        const heartbeat = setInterval(() => {
          const now = performance.now();
          maxGap = Math.max(maxGap, now - last);
          last = now;
          ticks++;
        }, 10);
        try {
          return await new Promise((resolve, reject) => {
            const timeout = setTimeout(
              () => reject(new Error("Benchmark timed out")),
              30000,
            );
            w.onmessage = (e) => {
              if (e.data.kind === "error") {
                clearTimeout(timeout);
                reject(new Error(e.data.message));
              }
              if (e.data.kind === "ready") {
                clearTimeout(timeout);
                const p = e.data.profile;
                resolve({
                  wallMs: performance.now() - start,
                  parseMs: p.timings.parseMs,
                  profileMs: p.timings.profileMs,
                  rows: p.rows,
                  columns: p.columnCount,
                  mean: p.columns[1].numeric?.mean,
                  maxHeartbeatGapMs: ticks ? maxGap : null,
                });
              }
            };
            w.onerror = () => reject(new Error("Worker failed"));
            w.postMessage({
              kind: "load",
              jobId: "benchmark",
              file,
              source: { kind: "synthetic", exampleId: "benchmark" },
            });
          });
        } finally {
          clearInterval(heartbeat);
          w.terminate();
        }
      },
      { url, csv },
    );
    if (
      result.rows !== rows ||
      result.columns !== columns ||
      !result.mean?.available ||
      Math.abs(result.mean.value - 4.5) > 1e-10
    )
      throw new Error("Invalid benchmark result");
    samples.push(result);
  }
  const sorted = samples.map((s) => s.wallMs).sort((a, b) => a - b);
  const measurement = {
    rows,
    columns,
    bytes: Buffer.byteLength(csv),
    medianMs: sorted[1],
    minMs: sorted[0],
    maxMs: sorted[2],
    maxHeartbeatGapMs: Math.max(...samples.map((s) => s.maxHeartbeatGapMs ?? 0)),
    samples,
  };
  measurements.push(measurement);
  console.log(JSON.stringify(measurement));
}
const maximum = fixture(20000, 100, true);
const upload = () =>
  page.getByLabel("Local CSV file", { exact: true }).setInputFiles({
    name: "maximum.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(maximum),
  });
await upload();
await expect(page.getByRole("button", { name: "Cancel processing" })).toBeVisible();
const cancelStart = performance.now();
await page.getByRole("button", { name: "Cancel processing" }).click();
await expect(page.getByTestId("processing-status")).toContainText("Processing canceled");
const cancelMs = performance.now() - cancelStart;
await expect(page.getByTestId("row-count")).toHaveText("24");
await page.evaluate(() => {
  window.benchState = { last: performance.now(), max: 0, ticks: 0 };
  window.benchTimer = setInterval(() => {
    const b = window.benchState,
      now = performance.now();
    b.max = Math.max(b.max, now - b.last);
    b.last = now;
    b.ticks++;
  }, 10);
});
const restartStart = performance.now();
await page.getByRole("button", { name: "Restart last file" }).click();
await expect(page.getByTestId("row-count")).toHaveText("20,000", { timeout: 30000 });
await expect(page.locator(".preview-scroll tbody tr")).toHaveCount(20);
const restartMs = performance.now() - restartStart;
const uiHeartbeat = await page.evaluate(() => {
  clearInterval(window.benchTimer);
  return window.benchState;
});
await page.getByRole("button", { name: "Reset session" }).click();
await expect(page.getByTestId("row-count")).toHaveCount(0);
const report = {
  date: "2026-12-08",
  runtime: {
    node: process.version,
    browser: browser.version(),
    arch: os.arch(),
    osRelease: os.release(),
    cpu: os.cpus()[0].model,
    memoryGiB: os.totalmem() / 2 ** 30,
  },
  method:
    "Three fresh browser workers per case; warm worker asset cache; fixed synthetic CSV. Wall includes startup, File read, parsing, profiling and profile reply; main heartbeat every 10 ms. Full UI maximum-file run separately measures restart through first 20-row preview.",
  measurements,
  maximumUi: {
    bytes: Buffer.byteLength(maximum),
    cancelMs,
    restartThroughPreviewMs: restartMs,
    maxHeartbeatGapMs: uiHeartbeat.max,
    ticks: uiHeartbeat.ticks,
  },
};
await writeFile("work/phase2-benchmarks.json", JSON.stringify(report, null, 2) + "\n");
console.log("MAXIMUM_UI", JSON.stringify(report.maximumUi));
await browser.close();
