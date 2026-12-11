import { chromium, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import os from "node:os";
function fixture(rows, columns, exact = false) {
  const headers = [
    "date",
    "group",
    "note",
    "x",
    "y",
    ...Array.from({ length: columns - 5 }, (_, i) => "v" + i),
  ];
  const records = Array.from({ length: rows }, (_, i) => [
    new Date(Date.UTC(2020, 0, 1 + (i % 365))).toISOString().slice(0, 10),
    ["A", "B", "C"][i % 3],
    "pad",
    String(i % 100),
    String(2 * (i % 100)),
    ...Array.from({ length: columns - 5 }, (_, j) => String((i + j) % 10)),
  ]);
  let text = headers.join(",") + "\n" + records.map((r) => r.join(",")).join("\n");
  if (exact) {
    let extra = 5242880 - Buffer.byteLength(text);
    if (extra < 0) throw new Error("Maximum fixture too large");
    for (let i = 0; extra > 0; i++) {
      const amount = Math.min(extra, 9000);
      records[i][2] += "x".repeat(amount);
      extra -= amount;
    }
    text = headers.join(",") + "\n" + records.map((r) => r.join(",")).join("\n");
  }
  return text;
}
await mkdir("work", { recursive: true });
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1100 } }),
    page = await context.newPage();
  await page.goto("http://127.0.0.1:3002/visualization-studio", {
    waitUntil: "networkidle",
  });
  const started = page.waitForEvent("worker");
  await page.getByRole("button", { name: "Load Community garden" }).click();
  const url = (await started).url();
  await expect(page.getByTestId("chart-status")).toContainText("Chart ready");
  const cases = [];
  for (const [rows, columns, exact] of [
    [100, 12, false],
    [1000, 12, false],
    [5000, 12, false],
    [10000, 12, false],
    [20000, 12, false],
    [20000, 100, true],
  ]) {
    const csv = fixture(rows, columns, exact),
      samples = [];
    for (let repetition = 0; repetition < 3; repetition++) {
      const sample = await page.evaluate(
        async ({ url, csv, rows }) => {
          const worker = new Worker(url),
            jobId = "benchmark",
            file = new File([csv], "chart-benchmark.csv", { type: "text/csv" });
          let id = 0;
          const ask = (payload, kind) =>
            new Promise((resolve, reject) => {
              const timeout = setTimeout(
                () => reject(new Error("Benchmark query timeout")),
                30000,
              );
              worker.onmessage = (e) => {
                if (e.data.kind === "error" || e.data.kind === "query-error") {
                  clearTimeout(timeout);
                  reject(new Error(e.data.message));
                } else if (e.data.kind === kind) {
                  clearTimeout(timeout);
                  resolve(e.data);
                }
              };
              worker.onerror = () => reject(new Error("Worker error"));
              worker.postMessage({ ...payload, jobId, requestId: ++id });
            });
          try {
            const before = performance.now();
            const ready = await ask(
              {
                kind: "load",
                file,
                source: { kind: "synthetic", exampleId: "visualization-benchmark" },
              },
              "ready",
            );
            if (ready.profile.rows !== rows) throw new Error("Unexpected row count");
            const importMs = performance.now() - before,
              measurements = [];
            for (const kind of [
              "scatter",
              "histogram",
              "bar",
              "box",
              "line",
              "heatmap",
            ]) {
              const spec = {
                kind,
                x: kind === "bar" ? "c1" : kind === "line" ? "c0" : "c3",
                y: "c4",
                group: kind === "box" ? "c1" : "",
                columns: ready.profile.columns
                  .filter((c) => c.type === "numeric" && !c.identifier)
                  .slice(0, 12)
                  .map((c) => c.id),
                categories: [],
                bins: 20,
                aggregation: kind === "bar" || kind === "line" ? "mean" : "none",
                timeUnit: "day",
                title: "",
                xLabel: "",
                yLabel: "",
              };
              let ticks = 0,
                max = 0,
                last = performance.now();
              const heartbeat = setInterval(() => {
                  const now = performance.now();
                  max = Math.max(max, now - last);
                  last = now;
                  ticks++;
                }, 10),
                start = performance.now();
              let reply;
              try {
                reply = await ask({ kind: "chart", spec, offset: 0 }, "chart");
              } finally {
                clearInterval(heartbeat);
              }
              const wallMs = performance.now() - start,
                m = reply.model;
              if (
                !m.plot ||
                m.unavailable ||
                m.counts.eligible !== rows ||
                m.table.rows.length > 20
              )
                throw new Error("Invalid benchmark chart");
              if (
                kind === "scatter" &&
                (!m.plot.r.available || Math.abs(m.plot.r.value - 1) > 1e-10)
              )
                throw new Error("Full-data correlation failed");
              if (
                kind === "histogram" &&
                m.plot.bins.reduce((n, b) => n + b.count, 0) !== rows
              )
                throw new Error("Bin conservation failed");
              if (kind === "box" && m.plot.items.reduce((n, b) => n + b.n, 0) !== rows)
                throw new Error("Group conservation failed");
              if (
                kind === "line" &&
                m.plot.series.flatMap((s) => s.points).reduce((n, p) => n + p.n, 0) !==
                  rows
              )
                throw new Error("Time conservation failed");
              if (kind === "heatmap" && m.plot.cells.some((c) => c.n !== rows))
                throw new Error("Pair denominators failed");
              measurements.push({
                kind,
                wallMs,
                displayed: m.counts.displayed,
                eligible: m.counts.eligible,
                maxHeartbeatGapMs: ticks ? max : null,
              });
            }
            return { importMs, measurements };
          } finally {
            worker.terminate();
          }
        },
        { url, csv, rows },
      );
      samples.push(sample);
    }
    const measurement = {
      rows,
      columns,
      bytes: Buffer.byteLength(csv),
      charts: samples[0].measurements.map((m, i) => {
        const times = samples.map((s) => s.measurements[i].wallMs).sort((a, b) => a - b);
        return {
          kind: m.kind,
          medianMs: times[1],
          minMs: times[0],
          maxMs: times[2],
          displayed: m.displayed,
          eligible: m.eligible,
          maxHeartbeatGapMs: Math.max(
            ...samples.map((s) => s.measurements[i].maxHeartbeatGapMs ?? 0),
          ),
        };
      }),
      samples,
    };
    cases.push(measurement);
    console.log(
      JSON.stringify({
        rows,
        columns,
        bytes: measurement.bytes,
        charts: measurement.charts,
      }),
    );
  }
  // Measure full production UI separately after importing the maximum file.
  await page.getByText("Choose or replace the dataset", { exact: true }).click();
  await page.getByLabel("Local CSV file", { exact: true }).setInputFiles({
    name: "maximum.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(fixture(20000, 100, true)),
  });
  await expect(page.getByTestId("chart-count-total")).toHaveText("20,000");
  await expect(page.getByTestId("chart-status")).toContainText("Chart ready");
  const ui = [];
  for (const kind of ["scatter", "histogram", "bar", "box", "line", "heatmap"]) {
    await page
      .getByRole("combobox", { name: "Chart type", exact: true })
      .selectOption(kind);
    if (kind === "line")
      await page
        .getByRole("combobox", { name: "Aggregation", exact: true })
        .selectOption("mean");
    if (kind === "heatmap")
      for (let i = 2; i < 12; i++)
        await page.locator(".numeric-options input").nth(i).check();
    await page.evaluate(() => {
      window.visualizationBench = { last: performance.now(), max: 0, ticks: 0 };
      window.visualizationTimer = setInterval(() => {
        const b = window.visualizationBench,
          now = performance.now();
        b.max = Math.max(b.max, now - b.last);
        b.last = now;
        b.ticks++;
      }, 10);
    });
    const start = performance.now();
    await page.getByRole("button", { name: "Build chart", exact: true }).click();
    await expect(page.getByTestId("chart-canvas")).toHaveAttribute(
      "data-chart-kind",
      kind,
    );
    await expect(page.getByTestId("chart-status")).toContainText("Chart ready");
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    const wallMs = performance.now() - start,
      heartbeat = await page.evaluate(() => {
        clearInterval(window.visualizationTimer);
        return window.visualizationBench;
      });
    ui.push({
      kind,
      wallMs,
      maxHeartbeatGapMs: heartbeat.max,
      ticks: heartbeat.ticks,
      svgElements: await page.locator('[data-testid="chart-canvas"] svg *').count(),
    });
  }
  await page.getByRole("button", { name: "Clear session", exact: true }).click();
  const report = {
    date: "2026-12-08",
    runtime: {
      node: process.version,
      browser: browser.version(),
      cpu: os.cpus()[0].model,
      memoryGiB: os.totalmem() / 2 ** 30,
      arch: os.arch(),
      osRelease: os.release(),
    },
    method:
      "Three fresh workers per size, warmed assets. CSV import once, then each chart request once per worker. Worker wall includes transformation and bounded reply; excludes fixture injection. Three original synthetic groups and repeated ISO dates; line uses explicit day means. UI measured separately once per chart after the maximum import, from Build click through two animation frames; includes automation overhead. Main heartbeat every 10 ms; null or aggregate zero means a request ended before a tick.",
    cases,
    maximumUi: ui,
  };
  await writeFile("work/phase3-benchmarks.json", JSON.stringify(report, null, 2) + "\n");
  console.log("MAXIMUM_UI", JSON.stringify(ui));
} finally {
  await browser.close();
}
