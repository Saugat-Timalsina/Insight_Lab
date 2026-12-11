import type {
  ColumnDetail,
  ColumnProfile,
  ColumnType,
  DatasetProfile,
  DatasetSource,
  Frequency,
  PreviewPage,
  TypeEvidence,
} from "@/types/dataset";
import type { RawTable } from "@/lib/csv/parse";
import { DATA_LIMITS } from "@/lib/csv/limits";
import { summarize } from "@/lib/statistics/numeric";
import {
  isMissing,
  numericValue,
  protectedNumber,
  invalidNumber,
  validDate,
  datePattern,
  booleanValue,
} from "./inference";
import { columnDiagnostics, datasetDiagnostics } from "./diagnostics";
export type Analysis = {
  table: RawTable;
  profile: DatasetProfile;
  frequencies: Frequency[][];
  numericViews: ColumnDetail["numeric"][];
  duplicateIndices: Set<number>;
};
export function profileTable(
  table: RawTable,
  meta: { id: string; name: string; source: DatasetSource; parseMs: number },
  progress: (fraction: number) => void = () => {},
): Analysis {
  const started = performance.now(),
    n = table.rows.length;
  const duplicateIndices = new Set<number>(),
    seen = new Set<string>();
  let rowsWithMissing = 0;
  table.rows.forEach((row, i) => {
    const key = JSON.stringify(row);
    if (seen.has(key)) duplicateIndices.add(i);
    else seen.add(key);
    if (row.some(isMissing)) rowsWithMissing++;
  });
  const frequencies: Frequency[][] = [],
    numericViews: ColumnDetail["numeric"][] = [];
  const columns: ColumnProfile[] = table.headers.map((name, index) => {
    const evidence: TypeEvidence = {
      numeric: 0,
      boolean: 0,
      date: 0,
      text: 0,
      protected: 0,
      invalidDates: 0,
      invalidNumbers: 0,
      whitespace: 0,
    };
    const counts = new Map<string, number>(),
      values: number[] = [];
    let missing = 0;
    for (const row of table.rows) {
      const raw = row[index]!;
      if (isMissing(raw)) {
        missing++;
        continue;
      }
      counts.set(raw, (counts.get(raw) ?? 0) + 1);
      if (raw !== raw.trim()) evidence.whitespace++;
      const value = numericValue(raw);
      if (value !== null) {
        evidence.numeric++;
        values.push(value);
      } else if (protectedNumber(raw)) evidence.protected++;
      else if (invalidNumber(raw)) evidence.invalidNumbers++;
      else if (booleanValue(raw)) evidence.boolean++;
      else if (validDate(raw)) evidence.date++;
      else if (datePattern(raw)) evidence.invalidDates++;
      else evidence.text++;
    }
    const present = n - missing,
      unique = counts.size,
      reasons: string[] = [];
    const normalized = name
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, "_");
    if (
      /^(id|identifier|uuid|key|code|zip|postcode|postal_code|.*_id|.*_code)$/.test(
        normalized,
      )
    )
      reasons.push("The header resembles an identifier or code.");
    if (evidence.protected)
      reasons.push(
        evidence.protected +
          " entries have leading zeros or integers outside safe numeric precision.",
      );
    let type: ColumnType = "categorical";
    if (!present) type = "unknown";
    else if (evidence.numeric === present) type = "numeric";
    else if (evidence.boolean === present) type = "boolean";
    else if (evidence.date === present) type = "date-like";
    else if (evidence.numeric || evidence.boolean || evidence.date) type = "mixed";
    if (type === "categorical" && present >= 10 && unique / present >= 0.98)
      reasons.push(
        "At least 98% of nonmissing raw labels are distinct (10 or more observations).",
      );
    if (reasons.length && type === "numeric") type = "categorical";
    const frequency = Array.from(counts, ([value, count]) => ({
      value,
      count,
      proportion: count / present,
    })).sort(
      (a, b) => b.count - a.count || (a.value < b.value ? -1 : a.value > b.value ? 1 : 0),
    );
    frequencies.push(frequency);
    const numeric = summarize(values, missing, present - values.length);
    numericViews.push(numeric);
    const mostFrequentCount = frequency[0]?.count ?? 0;
    const c: ColumnProfile = {
      id: "c" + index,
      name,
      type,
      missing,
      present,
      unique,
      constant: unique === 1,
      identifier: reasons.length > 0,
      identifierReasons: reasons,
      evidence,
      numeric: type === "numeric" ? numeric : null,
      mostFrequentCount,
      modeTies: frequency.filter((f) => f.count === mostFrequentCount).length,
    };
    progress((index + 1) / table.headers.length);
    return c;
  });
  const missing = columns.reduce((s, c) => s + c.missing, 0);
  const profile: DatasetProfile = {
    id: meta.id,
    name: meta.name,
    source: meta.source,
    methodVersion: "1.0",
    rows: n,
    columnCount: columns.length,
    missing,
    totalCells: n * columns.length,
    rowsWithMissing,
    duplicates: duplicateIndices.size,
    skippedBlankRecords: table.skippedBlankRecords,
    columns,
    diagnostics: [],
    timings: { parseMs: meta.parseMs, profileMs: performance.now() - started },
  };
  profile.diagnostics = [
    ...datasetDiagnostics(profile),
    ...columns.flatMap((c) => columnDiagnostics(c)),
  ];
  return { table, profile, frequencies, numericViews, duplicateIndices };
}
function offsetValue(offset: number, total: number, size: number) {
  return Number.isFinite(offset)
    ? Math.min(
        Math.max(0, Math.trunc(offset)),
        Math.max(0, Math.floor((total - 1) / size) * size),
      )
    : 0;
}
export function previewPage(analysis: Analysis, offset: number): PreviewPage {
  const start = offsetValue(offset, analysis.table.rows.length, DATA_LIMITS.previewRows);
  return {
    offset: start,
    total: analysis.table.rows.length,
    rows: analysis.table.rows
      .slice(start, start + DATA_LIMITS.previewRows)
      .map((cells, i) => ({
        index: start + i + 1,
        cells: [...cells],
        duplicate: analysis.duplicateIndices.has(start + i),
      })),
  };
}
export function columnDetail(
  analysis: Analysis,
  id: string,
  offset: number,
): ColumnDetail {
  const index = analysis.profile.columns.findIndex((c) => c.id === id);
  if (index < 0) throw new Error("Unknown column.");
  const all = analysis.frequencies[index]!,
    start = offsetValue(offset, all.length, DATA_LIMITS.frequencyPage);
  return {
    columnId: id,
    numeric: analysis.numericViews[index]!,
    frequency: all.slice(start, start + DATA_LIMITS.frequencyPage),
    offset: start,
    totalCategories: all.length,
  };
}
