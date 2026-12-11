import { test, expect } from "@playwright/test";
import type {
  AnalysisConfig,
  AnalysisInput,
  AnalysisResult,
} from "../../src/types/analysis";
const config: AnalysisConfig = {
  method: "regression",
  objective: "predict",
  x: "c2",
  y: "c3",
  group: "",
  groups: [],
  pairId: "",
  confidence: 0.95,
  seed: 20261209,
  design: {
    study: "observational",
    units: "independent",
    sampling: "probability",
    aligned: true,
    paired: false,
    measurement: true,
    distribution: true,
    linear: true,
    equalVariance: false,
    comparison: "unknown",
  },
};
test("real source and statistics workers preserve raw records, correlate replies, page/export and invalidate failed runs", async ({
  page,
}) => {
  const urls: string[] = [];
  page.on("worker", (w) => urls.push(w.url()));
  await page.goto("/statistics-lab");
  const csv =
    "unit,group,x,y\n" +
    Array.from(
      { length: 40 },
      (_, i) =>
        `unit${i + 1},${i % 2 ? "A" : "B"},${(i % 7) + 1},${2 * ((i % 7) + 1) + (i % 3)}`,
    ).join("\n");
  await page.getByLabel("Local CSV file", { exact: true }).setInputFiles({
    name: "worker.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv),
  });
  await page.getByLabel("Statistical method", { exact: true }).selectOption("regression");
  await page.getByRole("button", { name: "Run analysis", exact: true }).click();
  await expect(page.getByTestId("analysis-status")).toHaveText("Analysis ready.");
  expect(urls).toHaveLength(2);
  const r = await page.evaluate(
    async ({ sourceUrl, statisticsUrl, csv, config }) => {
      const source = new Worker(sourceUrl),
        stats = new Worker(statisticsUrl);
      let id = 0;
      async function ask(worker: Worker, payload: Record<string, unknown>, kind: string) {
        const requestId = ++id;
        return await new Promise<Record<string, unknown>>((resolve, reject) => {
          const timeout = setTimeout(
            () => reject(new Error("Integration timeout")),
            10000,
          );
          worker.onmessage = (e) => {
            if (e.data.kind === kind) {
              clearTimeout(timeout);
              if (e.data.requestId !== undefined && e.data.requestId !== requestId)
                reject(new Error("Correlation mismatch"));
              else resolve(e.data);
            }
          };
          worker.postMessage({ ...payload, requestId });
        });
      }
      try {
        await ask(
          source,
          {
            kind: "load",
            jobId: "statistics-integration",
            file: new File([csv], "private.csv"),
            source: { kind: "local" },
          },
          "ready",
        );
        const before = await ask(
            source,
            { kind: "preview", jobId: "statistics-integration", offset: 0 },
            "preview",
          ),
          input = await ask(
            source,
            { kind: "analysis-input", jobId: "statistics-integration", config },
            "analysis-input",
          ),
          first = await ask(stats, { kind: "run", input: input.input }, "result"),
          second = await ask(stats, { kind: "run", input: input.input }, "result"),
          result = first.result as AnalysisResult,
          table = result.tables[0]!,
          page = await ask(
            stats,
            { kind: "page", tableId: table.id, offset: 20 },
            "page",
          ),
          download = await ask(stats, { kind: "export", format: "json" }, "export"),
          after = await ask(
            source,
            { kind: "preview", jobId: "statistics-integration", offset: 0 },
            "preview",
          );
        const corrupted = structuredClone(input.input) as AnalysisInput;
        corrupted.counts.included++;
        const error = await ask(stats, { kind: "run", input: corrupted }, "error"),
          stale = await ask(stats, { kind: "export", format: "json" }, "error");
        return {
          before: before.page,
          after: after.page,
          result: result,
          identical: JSON.stringify(first.result) === JSON.stringify(second.result),
          page: page.page,
          download: download.download,
          error: error.message,
          stale: stale.message,
        };
      } finally {
        source.terminate();
        stats.terminate();
      }
    },
    { sourceUrl: urls[0]!, statisticsUrl: urls[1]!, csv, config },
  );
  expect(r.before).toEqual(r.after);
  expect(r.identical).toBe(true);
  expect(r.result.counts.included).toBe(40);
  expect((r.page as { offset: number; rows: unknown[] }).offset).toBe(20);
  const text = (r.download as { text: string }).text;
  expect(JSON.parse(text).tables[0].rows).toHaveLength(40);
  expect(text).not.toContain("private.csv");
  expect(r.error).toContain("safely");
  expect(r.stale).toContain("safely");
});
