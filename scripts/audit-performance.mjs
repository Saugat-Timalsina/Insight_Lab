import { chromium, expect } from "@playwright/test";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import os from "node:os";
import {
  configureStatistics,
  runStatistics,
  statisticalMethodIds,
} from "./statistics-browser.mjs";
import { configureEvidenceClaim, runEvidence } from "./evidence-browser.mjs";

// Original audit fixture: includes dates; all three source limits simultaneously.
function fixture() {
  const headers = [
    "unit",
    "group",
    "before",
    "after",
    "category",
    "response",
    "day",
    "note",
    ...Array.from({ length: 92 }, (_, j) => "v" + j),
  ];
  const records = Array.from({ length: 20000 }, (_, i) => [
    "u" + (i + 1),
    String.fromCharCode(65 + (i % 8)),
    String((i % 7) + 1),
    String(2 * ((i % 7) + 1) + (i % 3) - 1),
    i % 2 ? "Left" : "Right",
    Math.floor(i / 2) % 2 ? "Yes" : "No",
    new Date(Date.UTC(2024, 0, 1 + (i % 240))).toISOString().slice(0, 10),
    "pad",
    ...Array.from({ length: 92 }, (_, j) => String((i + j) % 10)),
  ]);
  const encode = () =>
    headers.join(",") + "\n" + records.map((r) => r.join(",")).join("\n");
  let extra = 5242880 - Buffer.byteLength(encode());
  if (extra < 0) throw Error("Oversize fixture");
  for (let i = 0; extra > 0; i++) {
    const n = Math.min(extra, 9000);
    records[i][7] += "x".repeat(n);
    extra -= n;
  }
  const csv = encode();
  if (Buffer.byteLength(csv) !== 5242880) throw Error("Wrong fixture bytes");
  return csv;
}
const csv = fixture(),
  browser = await chromium.launch();
const result = {
  date: "2026-12-10",
  hardware: {
    cpu: os.cpus()[0].model,
    memoryGiB: os.totalmem() / 2 ** 30,
    platform: os.platform(),
    release: os.release(),
    arch: os.arch(),
  },
  node: process.version,
  browser: browser.version(),
  fixture: {
    rows: 20000,
    columns: 100,
    bytes: Buffer.byteLength(csv),
    seed: "deterministic audit date/category fixture",
  },
  runs: [],
  limits:
    "Three UI samples per computation. CPU emulation applies to main page via CDP; worker throttling is not established. Heap is main JS isolate after requested GC, excludes workers/native/File/OS. No physical device or low-memory test. Automation/paint included in UI durations; worker durations include message cloning.",
};
await mkdir("work/audit", { recursive: true });
await mkdir("docs/audit/evidence/screenshots", { recursive: true });
try {
  for (const rate of [1, 4]) {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
      reducedMotion: "reduce",
    });
    await page.addInitScript(() => {
      const Native = Worker,
        dead = new WeakSet();
      window.auditPerf = { created: 0, terminated: 0, records: [] };
      window.Worker = class extends Native {
        constructor(...args) {
          super(...args);
          window.auditPerf.created++;
          const starts = new Map();
          this.auditStarts = starts;
          this.addEventListener("message", (e) => {
            const d = e.data;
            if (!d || d.kind === "progress") return;
            const key = d.requestId ?? "load",
              s = starts.get(key);
            if (!s) return;
            starts.delete(key);
            window.auditPerf.records.push({
              request: s.kind,
              response: d.kind ?? "experiment",
              ms: performance.now() - s.time,
              method: d.result?.method,
              experiment: s.experiment,
              timings: d.profile?.timings,
              rows: d.profile?.rows,
              columns: d.profile?.columnCount,
              chartKind: d.model?.spec?.kind,
            });
          });
        }
        postMessage(message, ...rest) {
          this.auditStarts.set(message.requestId ?? "load", {
            time: performance.now(),
            kind: message.kind ?? "experiment",
            experiment: message.config?.id,
          });
          return super.postMessage(message, ...rest);
        }
        terminate() {
          if (!dead.has(this)) {
            dead.add(this);
            window.auditPerf.terminated++;
          }
          return super.terminate();
        }
      };
    });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate });
    const run = { cpuRate: rate, measurements: [], heap: [], screens: [] };
    result.runs.push(run);
    const frame = () =>
      page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
      );
    async function measure(label, action, reps = 3) {
      const samples = [];
      for (let i = 0; i < reps; i++) {
        const start = performance.now();
        await action();
        await frame();
        samples.push(performance.now() - start);
      }
      const item = {
        label,
        samples,
        medianMs: [...samples].sort((a, b) => a - b)[Math.floor(samples.length / 2)],
      };
      run.measurements.push(item);
      console.log(JSON.stringify({ rate, ...item }));
      return item;
    }
    async function go(path) {
      await page.locator(".desktop-nav .lab-menu summary").click();
      await page.locator('.desktop-nav a[href="' + path + '"]').click();
    }
    async function heap(label) {
      await cdp.send("HeapProfiler.collectGarbage");
      run.heap.push({
        label,
        ...(await cdp.send("Runtime.getHeapUsage")),
        ...(await cdp.send("Memory.getDOMCounters")),
      });
    }
    async function shot(label, selector) {
      if (rate !== 1) return;
      for (const width of [1440, 390]) {
        await page.setViewportSize({ width, height: 1000 });
        const loc = page.locator(selector).first();
        await loc.scrollIntoViewIfNeeded();
        await frame();
        const path = "docs/audit/evidence/screenshots/" + label + "-" + width + ".png";
        await page.screenshot({ path });
        run.screens.push(path);
      }
      await page.setViewportSize({ width: 1440, height: 1000 });
    }
    async function download(name) {
      const start = performance.now(),
        event = page.waitForEvent("download");
      await page.getByRole("button", { name, exact: true }).click();
      const d = await event,
        p = await d.path(),
        bytes = (await readFile(p)).length;
      return { name, wallMs: performance.now() - start, bytes };
    }
    await page.goto("http://127.0.0.1:3002/dataset-doctor", { waitUntil: "networkidle" });
    await heap("empty");
    await measure(
      "source-import-through-preview",
      async () => {
        await page.getByLabel("Local CSV file", { exact: true }).setInputFiles({
          name: "audit-original-synthetic.csv",
          mimeType: "text/csv",
          buffer: Buffer.from(csv),
        });
        await expect(page.getByTestId("processing-status")).toContainText(
          "Dataset ready.",
        );
        await expect(page.getByTestId("row-count")).toHaveText("20,000");
      },
      3,
    );
    await shot("doctor", '[data-testid="row-count"]');
    await heap("accepted-source");
    await go("/visualization-studio");
    await expect(page.getByTestId("chart-status")).toContainText("Chart ready.");
    for (const kind of ["scatter", "histogram", "bar", "box", "line", "heatmap"]) {
      await page
        .getByRole("combobox", { name: "Chart type", exact: true })
        .selectOption(kind);
      if (kind === "line")
        await page
          .getByRole("combobox", { name: "Aggregation", exact: true })
          .selectOption("mean");
      if (kind === "histogram")
        await page.getByRole("spinbutton", { name: /Histogram bins/ }).fill("50");
      if (kind === "heatmap") {
        const boxes = page.locator(".numeric-options input");
        if (await boxes.count())
          for (const b of (await boxes.all()).slice(0, 12)) await b.check();
      }
      await measure("chart-" + kind, async () => {
        await page.getByRole("button", { name: "Build chart", exact: true }).click();
        await expect(page.getByTestId("chart-status")).toContainText("Chart ready.");
      });
      if (kind === "scatter" || kind === "line" || kind === "heatmap")
        await shot("chart-" + kind, ".chart-result");
    }
    run.chartExports = [];
    for (const name of [
      "Download SVG image",
      "Download PNG image",
      "Download visualization CSV",
      "Download methodology JSON",
    ])
      run.chartExports.push(await download(name));
    await go("/statistics-lab");
    for (const method of statisticalMethodIds) {
      await configureStatistics(page, method);
      await measure("statistics-" + method, () => runStatistics(page));
      if (method === "regression") await shot("statistics", ".stats-current");
    }
    await configureStatistics(page, "pearson");
    await runStatistics(page);
    await page
      .getByRole("link", {
        name: "Review this applied result in Evidence Checker",
        exact: true,
      })
      .click();
    await configureEvidenceClaim(page, { longText: true });
    await measure("evidence-30-rules", () => runEvidence(page));
    await page.getByLabel("Filter rule findings", { exact: true }).selectOption("all");
    await shot("evidence", ".evidence-results");
    run.evidenceExport = await download("Download evidence JSON");
    await page
      .getByRole("link", {
        name: "Continue to Research Readiness with these session outputs",
        exact: true,
      })
      .click();
    await measure("readiness-24-criteria-and-report", async () => {
      await page
        .getByRole("button", {
          name: "Link current question and selected outputs",
          exact: true,
        })
        .click();
      await page
        .getByRole("button", { name: "Generate report preview", exact: true })
        .click();
      await expect(page.getByTestId("readiness-report-preview")).toBeVisible();
    });
    await shot("readiness", ".readiness-overview");
    run.reportExports = [];
    for (const f of ["JSON report", "TEXT report", "CSV report", "manifest JSON"])
      run.reportExports.push(await download("Download " + f));
    await go("/bias-explorer");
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
      await measure("simulation-" + title, async () => {
        await page.getByRole("button", { name: "Reset experiment", exact: true }).click();
        await expect(page.locator(".bias-run-status")).toHaveText("Results ready.");
      });
    }
    await shot("bias", ".bias-run-status");
    await heap("full-workflow");
    const nav = [
      "/dataset-doctor",
      "/visualization-studio",
      "/statistics-lab",
      "/evidence-checker",
      "/research-readiness",
      "/bias-explorer",
    ];
    await measure(
      "six-module-navigation-cycle",
      async () => {
        for (const path of nav) {
          await go(path);
          await frame();
        }
      },
      10,
    );
    await heap("after-60-navigations");
    await go("/dataset-doctor");
    const start = performance.now();
    await page.getByLabel("Local CSV file", { exact: true }).setInputFiles({
      name: "audit-replacement.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(csv),
    });
    await expect(
      page.getByRole("button", { name: "Cancel processing", exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Cancel processing", exact: true }).click();
    await expect(page.getByTestId("processing-status")).toContainText("canceled");
    run.cancelMs = performance.now() - start;
    await expect(page.getByTestId("row-count")).toHaveText("20,000");
    await measure(
      "restart-canceled-full-limit-replacement",
      async () => {
        await page
          .getByRole("button", { name: "Restart last file", exact: true })
          .click();
        await expect(page.getByTestId("processing-status")).toContainText("ready");
      },
      1,
    );
    await heap("after-replacement");
    await page.getByRole("button", { name: "Clear session", exact: true }).click();
    await page
      .getByRole("button", { name: "Confirm clear session", exact: true })
      .click();
    await expect(page.getByTestId("row-count")).toHaveCount(0);
    await heap("after-clear");
    run.worker = await page.evaluate(() => window.auditPerf);
    await page.close();
    await writeFile(
      "work/audit/independent-performance.json",
      JSON.stringify(result, null, 2) + "\n",
    );
  }
} finally {
  await browser.close();
  await writeFile(
    "work/audit/independent-performance.json",
    JSON.stringify(result, null, 2) + "\n",
  );
}
