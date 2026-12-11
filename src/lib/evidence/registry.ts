import type { AnalysisResult } from "@/types/analysis";
import type { ChartModel } from "@/types/visualization";
import type { DatasetProfile } from "@/types/dataset";
import type {
  AnalysisEvidence,
  DatasetEvidence,
  ChartEvidence,
  EvidenceRecord,
} from "@/types/evidence";
export const REGISTRY_LIMIT = 8;
export function datasetEvidence(p: DatasetProfile): DatasetEvidence {
  return structuredClone({
    id: p.id,
    source: p.source,
    rows: p.rows,
    columnCount: p.columnCount,
    missing: p.missing,
    rowsWithMissing: p.rowsWithMissing,
    duplicates: p.duplicates,
    methodVersion: p.methodVersion,
    diagnostics: p.diagnostics,
    columns: p.columns.map(({ id, name, type, missing, identifier }) => ({
      id,
      name,
      type,
      missing,
      identifier,
    })),
    outliers: p.columns.map((c) => ({
      columnId: c.id,
      count: c.numeric?.outliers.available ? c.numeric.outliers.value.count : null,
    })),
  });
}
export function analysisEvidence(r: AnalysisResult): AnalysisEvidence {
  const { graphics, tables, ...rest } = r;
  void tables;
  const p = graphics.find((g) => g.kind === "chart" && g.model.plot?.kind === "scatter");
  const observedXRange =
    r.method === "regression" && p?.kind === "chart" && p.model.plot?.kind === "scatter"
      ? p.model.plot.xDomain
      : null;
  const included = new Set(r.includedRows);
  const excludedRows = Array.from({ length: r.counts.total }, (_, i) => i + 1).filter(
    (row) => !included.has(row),
  );
  return structuredClone({ ...rest, observedXRange, excludedRows });
}
export function chartEvidence(c: ChartModel): ChartEvidence {
  return structuredClone({
    datasetId: c.datasetId,
    methodVersion: c.methodVersion,
    sourceKind: c.sourceKind,
    spec: c.spec,
    variables: c.variables,
    counts: c.counts,
    notes: c.notes,
    summary: c.summary,
    unavailable: c.unavailable,
  });
}
export function invalidateEvidence(
  records: EvidenceRecord[],
  kind: EvidenceRecord["kind"],
  reason: string,
): EvidenceRecord[] {
  return records.map((r) =>
    r.kind === kind && r.status === "current" ? { ...r, status: "stale", reason } : r,
  );
}
export function registerEvidence(
  records: EvidenceRecord[],
  record: EvidenceRecord,
): EvidenceRecord[] {
  return [
    ...invalidateEvidence(records, record.kind, "Superseded by a newer applied result."),
    structuredClone(record),
  ].slice(-REGISTRY_LIMIT);
}
export const analysisVariables = (a: AnalysisEvidence) => [
  a.config.x,
  ...(["pearson", "spearman", "regression", "paired", "chi-square"].includes(a.method)
    ? [a.config.y]
    : []),
  ...(["welch", "anova"].includes(a.method) ||
  (a.method === "descriptive" && a.config.group)
    ? [a.config.group]
    : []),
];
