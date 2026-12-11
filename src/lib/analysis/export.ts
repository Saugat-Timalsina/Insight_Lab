import type { PreparedAnalysis, AnalysisTable } from "@/types/analysis";
import type { ChartDownload, ViewCell } from "@/types/visualization";
import { csvCell } from "@/lib/visualization/export";
export function analysisPage(
  prepared: PreparedAnalysis,
  id: string,
  offset: number,
): AnalysisTable {
  const t = prepared.fullTables.find((t) => t.id === id);
  if (!t || !Number.isInteger(offset) || offset < 0 || offset > Math.max(0, t.total - 1))
    throw new Error("Unavailable analysis table page.");
  return { ...t, offset, rows: t.rows.slice(offset, offset + 20) };
}
export function analysisExport(
  prepared: PreparedAnalysis,
  format: "json" | "csv",
): ChartDownload {
  const r = prepared.result,
    disclosure =
      "Educational analysis under student-supplied assumptions, not a validated research conclusion. Contains selected derived records and labels. No dataset filename or full raw table. Review before sharing.";
  if (format === "json")
    return {
      filename: `insightlab-${r.method}-analysis.json`,
      mime: "application/json",
      text:
        JSON.stringify(
          {
            ...r,
            graphics: undefined,
            tables: prepared.fullTables,
            exportPolicy: disclosure,
          },
          null,
          2,
        ) + "\n",
    };
  const rows: ViewCell[][] = [
    ["Section", "Item", "Field", "Value"],
    ["Policy", "Export", "Disclosure", disclosure],
    ["Provenance", "Analysis", "Schema version", r.schemaVersion],
    ["Provenance", "Analysis", "Engine version", r.engineVersion],
    ["Configuration", "Applied", "Settings", JSON.stringify(r.config)],
    ["Provenance", "Accepted dataset", "Context", JSON.stringify(r.provenance)],
    ...Object.entries(r.counts).map(([k, v]) => ["Counts", "Observations", k, v]),
  ];
  for (const m of r.measures) {
    rows.push([
      "Results",
      m.label,
      "Value",
      m.value.available ? m.value.value : `Unavailable: ${m.value.reason}`,
    ]);
    if (m.qualifier) rows.push(["Results", m.label, "Qualifier", m.qualifier]);
    rows.push(["Results", m.label, "Meaning", m.meaning]);
  }
  for (const i of r.intervals)
    rows.push(["Intervals", i.label, "Definition", JSON.stringify(i)]);
  for (const a of r.assumptions) rows.push(["Assumptions", a.title, a.kind, a.detail]);
  for (const [i, w] of [...r.warnings, ...r.limitations].entries())
    rows.push(["Warnings and limitations", i + 1, "Detail", w]);
  rows.push([
    "Reproducibility",
    "Analysis",
    "Details",
    JSON.stringify(r.reproducibility),
  ]);
  for (const t of prepared.fullTables)
    for (const [i, row] of t.rows.entries())
      for (const [j, v] of row.entries()) rows.push([t.title, i + 1, t.headers[j]!, v]);
  return {
    filename: `insightlab-${r.method}-analysis.csv`,
    mime: "text/csv;charset=utf-8",
    text: rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n",
  };
}
