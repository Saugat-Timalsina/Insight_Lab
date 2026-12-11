import type { ChartSpec } from "../../src/types/visualization";
import { test, expect } from "@playwright/test";
import type { WorkerResponse, WorkerRequest } from "../../src/types/dataset";
test("real browser worker returns typed profiles, raw pages, details and safe errors", async ({
  page,
}) => {
  await page.goto("/dataset-doctor", { waitUntil: "networkidle" });
  const started = page.waitForEvent("worker");
  await page.getByRole("button", { name: "Load Community garden" }).click();
  const url = (await started).url();
  await expect(page.getByTestId("row-count")).toHaveText("24");
  const result = await page.evaluate(async (workerUrl) => {
    const worker = new Worker(workerUrl);
    const jobId = "integration";
    let progress = 0;
    const request = (data: WorkerRequest, kind: WorkerResponse["kind"]) =>
      new Promise<WorkerResponse>((resolve, reject) => {
        const timeout = setTimeout(
          () => reject(new Error("Worker response timeout")),
          5000,
        );
        worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
          if (e.data.kind === "progress") {
            progress++;
            return;
          }
          if (e.data.kind === kind) {
            clearTimeout(timeout);
            resolve(e.data);
          }
        };
        worker.postMessage(data);
      });
    try {
      const ready = await request(
        {
          kind: "load",
          jobId,
          file: new File(["id,value\n001,1\n002,2\n001,1"], "sample.csv"),
          source: { kind: "local" },
        },
        "ready",
      );
      const repeatedLoad = await request(
        {
          kind: "load",
          jobId: "replacement",
          file: new File(["x\n99"], "other.csv"),
          source: { kind: "local" },
        },
        "error",
      );
      const preview = await request(
        { kind: "preview", jobId, requestId: 1, offset: 0 },
        "preview",
      );
      const column = await request(
        { kind: "column", jobId, requestId: 2, columnId: "c1", offset: 0 },
        "column",
      );
      const invalid = await request(
        { kind: "column", jobId, requestId: 3, columnId: "not-a-column", offset: 0 },
        "query-error",
      );
      const spec: ChartSpec = {
        kind: "histogram",
        x: "c1",
        y: "",
        group: "",
        columns: [],
        categories: [],
        bins: 2,
        aggregation: "none",
        timeUnit: "day",
        title: "Worker histogram",
        xLabel: "",
        yLabel: "",
      };
      const chart = await request(
        { kind: "chart", jobId, requestId: 4, spec, offset: 0 },
        "chart",
      );
      const categories = await request(
        {
          kind: "categories",
          jobId,
          requestId: 5,
          columnId: "c0",
          search: "00",
          offset: 0,
        },
        "categories",
      );
      const exported = await request(
        { kind: "chart-export", jobId, requestId: 6, spec, format: "csv" },
        "chart-export",
      );
      const methodology = await request(
        { kind: "chart-export", jobId, requestId: 7, spec, format: "json" },
        "chart-export",
      );
      const previewAfterChart = await request(
        { kind: "preview", jobId, requestId: 8, offset: 0 },
        "preview",
      );
      const badWorker = new Worker(workerUrl);
      const malformed = await new Promise<WorkerResponse>((resolve, reject) => {
        const t = setTimeout(() => reject(new Error("Error timeout")), 5000);
        badWorker.onmessage = (e: MessageEvent<WorkerResponse>) => {
          if (e.data.kind === "error") {
            clearTimeout(t);
            resolve(e.data);
          }
        };
        badWorker.postMessage({
          kind: "load",
          jobId: "bad",
          file: new File(['x,y\n1,"broken'], "bad.csv"),
          source: { kind: "local" },
        } satisfies WorkerRequest);
      });
      badWorker.terminate();
      return {
        ready,
        repeatedLoad,
        preview,
        column,
        invalid,
        malformed,
        progress,
        chart,
        categories,
        exported,
        methodology,
        previewAfterChart,
      };
    } finally {
      worker.terminate();
    }
  }, url);
  expect(result.progress).toBeGreaterThan(0);
  expect(result.repeatedLoad).toMatchObject({ kind: "error", jobId: "replacement" });
  expect(result.ready).toMatchObject({
    kind: "ready",
    jobId: "integration",
    profile: { rows: 3, duplicates: 1, methodVersion: "1.0" },
  });
  expect(result.preview).toMatchObject({
    kind: "preview",
    requestId: 1,
    page: {
      rows: [
        { cells: ["001", "1"], duplicate: false },
        { cells: ["002", "2"], duplicate: false },
        { cells: ["001", "1"], duplicate: true },
      ],
    },
  });
  expect(result.column).toMatchObject({
    kind: "column",
    requestId: 2,
    detail: {
      numeric: {
        valid: 3,
        missing: 0,
        invalid: 0,
        mean: { available: true, value: 4 / 3 },
      },
    },
  });
  expect(result.chart).toMatchObject({
    kind: "chart",
    requestId: 4,
    model: {
      datasetId: "integration",
      title: "Worker histogram",
      counts: { eligible: 3, displayed: 2 },
      table: {
        rows: [
          [1, 1.5, "no", 2, 2 / 3],
          [1.5, 2, "yes", 1, 1 / 3],
        ],
      },
    },
  });
  expect(result.categories).toMatchObject({
    kind: "categories",
    page: {
      total: 2,
      options: [
        { value: "001", count: 2 },
        { value: "002", count: 1 },
      ],
    },
  });
  expect(result.exported).toMatchObject({
    kind: "chart-export",
    download: { filename: "insightlab-histogram-visualization-data.csv" },
  });
  if (result.methodology.kind === "chart-export")
    expect(JSON.parse(result.methodology.download.text).counts.eligible).toBe(3);
  expect(result.previewAfterChart).toMatchObject({
    kind: "preview",
    page: {
      rows: [{ cells: ["001", "1"] }, { cells: ["002", "2"] }, { cells: ["001", "1"] }],
    },
  });
  expect(result.invalid.kind).toBe("query-error");
  expect(result.malformed).toMatchObject({ kind: "error", jobId: "bad" });
});
