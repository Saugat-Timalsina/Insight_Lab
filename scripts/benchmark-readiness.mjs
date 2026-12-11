import { chromium, expect } from "@playwright/test";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import os from "node:os";
import {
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
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (message, options = []) {
      if (message.kind === "load")
        window.readinessImports = (window.readinessImports ?? 0) + 1;
      return Reflect.apply(post, this, [message, options]);
    };
  });
  async function sample(label) {
    const samples = [];
    for (let n = 0; n < 3; n++) {
      await page.evaluate(() => {
        window.readinessGaps = [];
        let last = performance.now();
        window.readinessBeat = setInterval(() => {
          const now = performance.now();
          window.readinessGaps.push(now - last);
          last = now;
        }, 10);
      });
      const start = performance.now();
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
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
      const wallMs = performance.now() - start;
      samples.push(
        await page.evaluate((wallMs) => {
          clearInterval(window.readinessBeat);
          return {
            wallMs,
            maxHeartbeatGapMs: Math.max(...window.readinessGaps),
            elements: document.querySelectorAll(".readiness-workspace *").length,
            reportCharacters: document.querySelector(".readiness-report pre").textContent
              .length,
          };
        }, wallMs),
      );
    }
    return {
      label,
      samples,
      medianWallMs: samples.map((s) => s.wallMs).sort((a, b) => a - b)[1],
    };
  }
  const source = await prepareEvidence(page, 20000, 100, true);
  await configureEvidenceClaim(page, { chart: true, longText: true });
  await runEvidence(page);
  await page
    .getByRole("link", {
      name: "Continue to Research Readiness with these session outputs",
      exact: true,
    })
    .click();
  cases.push(await sample("all-source-caps-long-claim"));
  for (const field of [
    "Project title",
    "Research objectives",
    "Hypothesis, if appropriate",
    "Context and collection notes",
    "Data-quality investigation",
    "Reason for the chart choices",
    "Scales, exclusions and visualization review",
    "Reason for the analytical method",
    "Known research limitations",
    "Ethical considerations",
    "Research reflection",
    "Plan to reproduce the computation",
    "Communication and audience plan",
  ])
    await page
      .getByLabel(field, { exact: true })
      .fill(
        "Original student-style synthetic benchmark metadata. ".repeat(45).slice(0, 2000),
      );
  for (const s of await page.locator(".readiness-dimension > summary").all())
    await s.click();
  for (const s of await page.locator(".readiness-criterion > details > summary").all())
    await s.click();
  cases.push(await sample("all-source-caps-and-expanded-24-criteria-long-project"));
  const exports = [];
  for (const format of ["JSON report", "TEXT report", "CSV report", "manifest JSON"]) {
    const event = page.waitForEvent("download"),
      start = performance.now();
    await page.getByRole("button", { name: "Download " + format, exact: true }).click();
    const d = await event,
      text = await readFile(await d.path(), "utf8");
    if (text.includes("includedRows") || text.includes("excludedRows"))
      throw new Error("Individual row indices leaked into a readiness export.");
    exports.push({
      format,
      wallMs: performance.now() - start,
      bytes: Buffer.byteLength(text),
    });
  }
  const imports = await page.evaluate(() => window.readinessImports);
  if (imports !== 1) throw new Error("Readiness must not reimport the research source.");
  const result = {
    date: "2026-12-10",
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
    exports,
    limits:
      "Desktop Chromium, warm assets, three samples, no throttling/concurrent tests. UI wall covers binding, assessment/render, full preview generation, automation polling/scrolling and two frames. Heartbeat is a responsiveness proxy, not input-delay/heap/low-memory/mobile/battery measurement. Exports include browser prep, automation and completed download; not isolated serialization or disk latency.",
  };
  await writeFile("work/phase7-benchmarks.json", JSON.stringify(result, null, 2) + "\n");
  console.log(JSON.stringify(result));
} finally {
  await browser.close();
}
