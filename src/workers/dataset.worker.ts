import { prepareAnalysisInput } from "@/lib/analysis/input";
import { prepareChart, chartPage, categoryPage } from "@/lib/visualization/transform";
import { visualizationExport } from "@/lib/visualization/export";
import type { PreparedChart, ChartSpec } from "@/types/visualization";
let cachedChart: { key: string; prepared: PreparedChart } | null = null;
function chart(analysis: Analysis, spec: ChartSpec) {
  const key = JSON.stringify(spec);
  if (cachedChart?.key !== key)
    cachedChart = { key, prepared: prepareChart(analysis, spec) };
  return cachedChart!.prepared;
}
import type { WorkerRequest, WorkerResponse } from "@/types/dataset";
import { readCsv } from "@/lib/csv/parse";
import { DatasetError } from "@/lib/csv/limits";
import {
  profileTable,
  previewPage,
  columnDetail,
  type Analysis,
} from "@/lib/profiling/profile";
let analysis: Analysis | null = null;
let loadStarted = false;
const send = (message: WorkerResponse) => self.postMessage(message);
self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const request = event.data;
  if (
    !request ||
    typeof request !== "object" ||
    Array.isArray(request) ||
    typeof request.jobId !== "string" ||
    request.jobId.length > 100 ||
    ![
      "load",
      "analysis-input",
      "chart",
      "categories",
      "chart-export",
      "preview",
      "column",
    ].includes(request.kind) ||
    (request.kind !== "load" &&
      (!Number.isSafeInteger(request.requestId) || request.requestId < 1))
  ) {
    send({
      kind: "query-error",
      jobId: "",
      requestId: 0,
      message: "Malformed local dataset request.",
    });
    return;
  }
  if (request.kind === "load") {
    const { jobId, file, source } = request;
    if (loadStarted) {
      send({
        kind: "error",
        jobId,
        message: "This worker accepts one import. Create a fresh worker for replacement.",
      });
      return;
    }
    loadStarted = true;
    let last = 0;
    const progress = (stage: string, value: number) => {
      const now = performance.now();
      if (now - last > 45 || value === 0 || value === 100) {
        last = now;
        send({ kind: "progress", jobId, stage, progress: value });
      }
    };
    try {
      progress("Reading file", 0);
      const start = performance.now();
      const table = await readCsv(file, (fraction) =>
        progress("Parsing rows", Math.round(fraction * 60)),
      );
      const parseMs = performance.now() - start;
      analysis = profileTable(
        table,
        { id: jobId, name: file.name, source, parseMs },
        (fraction) => progress("Profiling columns", 60 + Math.round(fraction * 40)),
      );
      send({ kind: "ready", jobId, profile: analysis.profile });
    } catch (error) {
      analysis = null;
      send({
        kind: "error",
        jobId,
        message:
          error instanceof DatasetError
            ? error.message
            : "The dataset could not be processed safely. Try a smaller UTF-8 CSV. Your previous dataset is unchanged.",
      });
    }
    return;
  }
  if (!analysis || analysis.profile.id !== request.jobId) return;
  try {
    if (request.kind === "analysis-input")
      send({
        kind: "analysis-input",
        jobId: request.jobId,
        requestId: request.requestId,
        input: prepareAnalysisInput(analysis, request.config),
      });
    if (request.kind === "chart")
      send({
        kind: "chart",
        jobId: request.jobId,
        requestId: request.requestId,
        model: chartPage(chart(analysis, request.spec), request.offset),
      });
    if (request.kind === "categories")
      send({
        kind: "categories",
        jobId: request.jobId,
        requestId: request.requestId,
        page: categoryPage(analysis, request.columnId, request.search, request.offset),
      });
    if (request.kind === "chart-export")
      send({
        kind: "chart-export",
        jobId: request.jobId,
        requestId: request.requestId,
        download: visualizationExport(chart(analysis, request.spec), request.format),
      });
    if (request.kind === "preview")
      send({
        kind: "preview",
        jobId: request.jobId,
        requestId: request.requestId,
        page: previewPage(analysis, request.offset),
      });
    if (request.kind === "column")
      send({
        kind: "column",
        jobId: request.jobId,
        requestId: request.requestId,
        detail: columnDetail(analysis, request.columnId, request.offset),
      });
  } catch (error) {
    send({
      kind: "query-error",
      jobId: request.jobId,
      requestId: request.requestId,
      message:
        request.kind === "analysis-input" && error instanceof Error
          ? error.message
          : "This view is no longer available. Select the column again.",
    });
  }
};
