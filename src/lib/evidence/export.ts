import type { EvidenceEvaluation, ReflectionResponses } from "@/types/evidence";
import type { ChartDownload, ViewCell } from "@/types/visualization";
import { csvCell } from "@/lib/visualization/export";
import { evidenceRules } from "./engine";
export function evaluationExport(
  evaluation: EvidenceEvaluation,
  reflection: ReflectionResponses,
  format: "json" | "csv" | "text",
): ChartDownload {
  if (
    !["json", "csv", "text"].includes(format) ||
    Object.values(reflection).some((v) => typeof v !== "string" || v.length > 2000)
  )
    throw new Error("Unsupported report export.");
  const report = {
    ...evaluation,
    reflection: {
      origin: "student-assertion",
      semanticallyEvaluated: false,
      responses: reflection,
    },
    rules: evidenceRules.map(({ check, ...definition }) => {
      void check;
      return definition;
    }),
    disclosure:
      "Session-only educational evaluation of structured inputs. No grade, certification, independent verification or generated research conclusion. Contains private claims, assertions, selected computed summaries and logical included-row indices; review before sharing.",
  };
  const text = JSON.stringify(report, null, 2) + "\n",
    prefix =
      evaluation.input.mode === "demonstration"
        ? "insightlab-demonstration-evidence"
        : "insightlab-evidence";
  if (format === "json")
    return { filename: prefix + ".json", mime: "application/json", text };
  if (format === "text")
    return {
      filename: prefix + ".txt",
      mime: "text/plain;charset=utf-8",
      text: "InsightLab evidence evaluation — educational record\n" + text,
    };
  const rows: ViewCell[][] = [["Section", "Field", "Value"]];
  function flatten(v: unknown, path: string) {
    if (v === null || typeof v !== "object") {
      rows.push([
        "Evidence evaluation",
        path,
        v === null ? null : typeof v === "number" ? v : String(v),
      ]);
      return;
    }
    for (const [key, value] of Object.entries(v))
      flatten(value, path ? path + "." + key : key);
  }
  flatten(report, "");
  return {
    filename: prefix + ".csv",
    mime: "text/csv;charset=utf-8",
    text: rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n",
  };
}
