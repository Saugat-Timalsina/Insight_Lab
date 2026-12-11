/// <reference lib="webworker" />
import { analyze } from "@/lib/analysis/engine";
import { analysisPage, analysisExport } from "@/lib/analysis/export";
import type { AnalysisInput, PreparedAnalysis } from "@/types/analysis";
let prepared: PreparedAnalysis | null = null;
self.onmessage = (
  event: MessageEvent<
    | { kind: "run"; requestId: number; input: AnalysisInput }
    | { kind: "page"; requestId: number; tableId: string; offset: number }
    | { kind: "export"; requestId: number; format: "json" | "csv" }
  >,
) => {
  const r = event.data;
  if (
    !r ||
    typeof r !== "object" ||
    Array.isArray(r) ||
    !["run", "page", "export"].includes(r.kind) ||
    !Number.isSafeInteger(r.requestId) ||
    r.requestId < 1
  ) {
    self.postMessage({
      kind: "error",
      requestId: 0,
      message: "Malformed local statistical request.",
    });
    return;
  }
  try {
    if (r.kind === "run") {
      prepared = null;
      prepared = analyze(r.input);
      self.postMessage({
        kind: "result",
        requestId: r.requestId,
        result: prepared.result,
      });
    } else if (r.kind === "page" && prepared)
      self.postMessage({
        kind: "page",
        requestId: r.requestId,
        page: analysisPage(prepared, r.tableId, r.offset),
      });
    else if (r.kind === "export" && prepared && ["json", "csv"].includes(r.format))
      self.postMessage({
        kind: "export",
        requestId: r.requestId,
        download: analysisExport(prepared, r.format),
      });
    else throw new Error();
  } catch {
    self.postMessage({
      kind: "error",
      requestId: r.requestId,
      message:
        "This statistical request could not be completed safely. Review the selected variables and settings, then run again.",
    });
  }
};
