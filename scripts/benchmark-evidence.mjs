import { chromium } from "@playwright/test";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import os from "node:os";
import {
  evidenceScenarios,
  prepareEvidence,
  configureEvidenceClaim,
  runEvidence,
} from "./evidence-browser.mjs";
const browser = await chromium.launch(),
  cases = [];
await mkdir("work", { recursive: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1100 },
    reducedMotion: "reduce",
  });
  await page.addInitScript(() => {
    const original = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (message, options = []) {
      if (message.kind === "load")
        window.evidenceImports = (window.evidenceImports ?? 0) + 1;
      return Reflect.apply(original, this, [message, options]);
    };
  });
  async function measure(label) {
    await runEvidence(page);
    await page.getByLabel("Filter rule findings", { exact: true }).selectOption("all");
    const samples = [];
    for (let n = 0; n < 3; n++) {
      await page.evaluate(() => {
        window.evidenceGaps = [];
        let last = performance.now();
        window.evidenceBeat = setInterval(() => {
          const now = performance.now();
          window.evidenceGaps.push(now - last);
          last = now;
        }, 10);
      });
      const start = performance.now();
      await runEvidence(page);
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
      const wallMs = performance.now() - start;
      samples.push(
        await page.evaluate(
          ({ wallMs }) => {
            clearInterval(window.evidenceBeat);
            const timing = [...document.querySelectorAll(".evidence-results p")].find(
              (e) => e.textContent.startsWith("Evaluation time:"),
            );
            return {
              wallMs,
              engineDisplayedMs: Number(
                timing.textContent.match(/Evaluation time: ([0-9.]+)/)[1],
              ),
              maxHeartbeatGapMs: window.evidenceGaps.length
                ? Math.max(...window.evidenceGaps)
                : null,
              resultElements: document.querySelectorAll(".evidence-results *").length,
              visibleFindingCards: document.querySelectorAll(".evidence-findings article")
                .length,
            };
          },
          { wallMs },
        ),
      );
    }
    return {
      label,
      samples,
      medianWallMs: samples.map((s) => s.wallMs).sort((a, b) => a - b)[1],
      medianEngineDisplayedMs: samples
        .map((s) => s.engineDisplayedMs)
        .sort((a, b) => a - b)[1],
    };
  }
  await page.goto("http://127.0.0.1:3002/evidence-checker", { waitUntil: "networkidle" });
  for (const [id] of evidenceScenarios) {
    await page.getByLabel("Evidence workspace", { exact: true }).selectOption(id);
    cases.push(await measure("demo-" + id));
  }
  const source = await prepareEvidence(page, 20000, 100, true);
  await configureEvidenceClaim(page);
  cases.push(await measure("source-at-all-caps"));
  await page
    .getByLabel("Intended research claim", { exact: true })
    .fill("Original synthetic claim text. ".repeat(80).slice(0, 2000));
  await page
    .getByLabel("Known research limitations", { exact: true })
    .fill("Original limitation metadata. ".repeat(90).slice(0, 2000));
  for (const label of [
    "Dataset provenance and collection procedure",
    "Documented sample population",
    "Documented temporal coverage",
    "Documented geographic coverage",
    "Variable definitions, units and measurement limitations",
  ])
    await page
      .getByLabel(label, { exact: true })
      .fill("Original source notes. ".repeat(100).slice(0, 2000));
  await page.getByLabel(/^I confirm that the structured category/).check();
  cases.push(await measure("source-at-all-caps-and-long-text"));
  const imports = await page.evaluate(() => window.evidenceImports);
  if (imports !== 1)
    throw new Error("Benchmark must use exactly one accepted source import.");
  const start = performance.now(),
    event = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download evidence JSON", exact: true }).click();
  const download = await event,
    text = await readFile(await download.path(), "utf8"),
    exportWallMs = performance.now() - start;
  const report = JSON.parse(text);
  if (
    report.findings.length !== 30 ||
    report.input.evidence[0].analysis.counts.included !== 20000
  )
    throw new Error("Unexpected benchmark report.");
  const result = {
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
    source,
    imports,
    cases,
    export: {
      format: "JSON",
      wallMs: exportWallMs,
      characters: text.length,
      includedIndices: report.input.evidence[0].analysis.includedRows.length,
      note: "Browser preparation, automation and completed local download; not isolated serialization or disk latency.",
    },
    limits:
      "Desktop Chromium, warm assets, three runs per case, no throttling/concurrent tests. Engine duration is displayed to 0.1 ms. Heartbeat gap is a responsiveness proxy; no heap/mobile/battery study.",
  };
  await writeFile("work/phase6-benchmarks.json", JSON.stringify(result, null, 2) + "\n");
  console.log(
    JSON.stringify({
      source,
      imports,
      cases: cases.map((c) => ({
        label: c.label,
        medianWallMs: c.medianWallMs,
        medianEngineDisplayedMs: c.medianEngineDisplayedMs,
        maxHeartbeatGapMs: Math.max(...c.samples.map((s) => s.maxHeartbeatGapMs ?? 0)),
      })),
      export: result.export,
    }),
  );
} finally {
  await browser.close();
}
