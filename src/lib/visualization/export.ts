import type { ChartDownload, PreparedChart, ViewCell } from "@/types/visualization";
export function csvCell(value: ViewCell): string {
  let text = value === null ? "" : String(value);
  // Only textual cells can carry spreadsheet instructions. Derived finite numbers
  // retain their numeric sign; raw category strings receive the protective prefix.
  if (
    typeof value === "string" &&
    (/^[\s\u0000-\u001f]*[=+\-@]/u.test(text) || /^[\t\r\n]/.test(text))
  )
    text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}
export function visualizationExport(
  prepared: PreparedChart,
  format: "csv" | "json",
): ChartDownload {
  const m = prepared.model;
  if (!m.plot || m.unavailable)
    throw new Error("Build an available chart before exporting.");
  const base = "insightlab-" + m.plot.kind;
  if (format === "csv")
    return {
      filename:
        base +
        (m.sourceKind === "synthetic" ? "-synthetic" : "") +
        "-visualization-data.csv",
      mime: "text/csv;charset=utf-8",
      text:
        [prepared.headers, ...prepared.rows]
          .map((row) => row.map(csvCell).join(","))
          .join("\r\n") + "\r\n",
    };
  return {
    filename: base + "-methodology.json",
    mime: "application/json",
    text:
      JSON.stringify(
        {
          schemaVersion: "1.0",
          methodVersion: m.methodVersion,
          chartType: m.plot.kind,
          variables: m.variables,
          sourceKind: m.sourceKind,
          title: m.title,
          axes: { x: m.xLabel, y: m.yLabel },
          configuration: m.spec,
          counts: m.counts,
          summary: m.summary,
          interpretation: m.notes,
          tableColumns: prepared.headers,
          exportPolicy:
            "CSV contains the full eligible visualization table, not merely sampled marks. Scatter rows are selected numerical analytical views with source record indices; other tables contain derived bins, groups, periods or pairwise coefficients. Missing and filtered observations are excluded as counted. Text beginning with spreadsheet formula/control prefixes is apostrophe-prefixed in CSV only. Source data remain unchanged. Review exports before sharing.",
          limitations:
            "Exploratory summaries do not establish causation, representativeness or scientific validity. No dataset filename or full raw table is included in this methodology file.",
        },
        null,
        2,
      ) + "\n",
  };
}
