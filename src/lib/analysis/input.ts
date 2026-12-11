import type { Analysis } from "@/lib/profiling/profile";
import { isMissing, numericValue } from "@/lib/profiling/inference";
import type { AnalysisConfig, AnalysisInput } from "@/types/analysis";
import { methodDefinition } from "@/content/statistical-methods";
export function validateAnalysis(c: AnalysisConfig) {
  if (!c || typeof c !== "object") throw new Error("Invalid analysis configuration.");
  methodDefinition(c.method);
  if (
    !["describe", "associate", "predict", "compare", "categorical"].includes(
      c.objective,
    ) ||
    ![0.9, 0.95, 0.99].includes(c.confidence) ||
    !Number.isInteger(c.seed) ||
    c.seed < 1 ||
    c.seed > 2147483646
  )
    throw new Error(
      "Choose supported analysis settings and an integer seed from 1 to 2147483646.",
    );
  if (
    [c.x, c.y, c.group, c.pairId].some((v) => typeof v !== "string" || v.length > 16) ||
    !Array.isArray(c.groups) ||
    c.groups.length > 8 ||
    c.groups.some((v) => typeof v !== "string" || v.length > 10000) ||
    new Set(c.groups).size !== c.groups.length
  )
    throw new Error("Invalid variables or group selection.");
  const d = c.design;
  if (
    !d ||
    !["unknown", "observational", "randomized", "nonrandomized"].includes(d.study) ||
    !["unknown", "independent", "clustered"].includes(d.units) ||
    !["unknown", "probability", "convenience"].includes(d.sampling) ||
    !["unknown", "independent", "paired"].includes(d.comparison) ||
    [d.aligned, d.paired, d.measurement, d.equalVariance, d.distribution, d.linear].some(
      (v) => typeof v !== "boolean",
    )
  )
    throw new Error("Confirm supported study-design settings.");
}
export function prepareAnalysisInput(a: Analysis, c: AnalysisConfig): AnalysisInput {
  validateAnalysis(c);
  const paired = c.method === "paired",
    xy = ["pearson", "spearman", "regression", "paired", "chi-square"].includes(c.method),
    category = c.method === "chi-square",
    grouped =
      ["welch", "anova"].includes(c.method) || (c.method === "descriptive" && !!c.group);
  const select = (id: string, kind: "numeric" | "category" | "id") => {
    const col = a.profile.columns.find((v) => v.id === id);
    if (!col)
      throw new Error("Select every required variable from the accepted dataset.");
    if (kind === "numeric" && (col.type !== "numeric" || col.identifier))
      throw new Error(
        "Select an inferred numeric measurement, not mixed values or a possible identifier. Review Dataset Doctor.",
      );
    if (
      kind === "category" &&
      (!["categorical", "boolean"].includes(col.type) || col.identifier)
    )
      throw new Error("Select a categorical or boolean variable.");
    return a.profile.columns.indexOf(col);
  };
  const xi = select(c.x, category ? "category" : "numeric"),
    yi = xy ? select(c.y, category ? "category" : "numeric") : -1,
    gi = grouped ? select(c.group, "category") : -1;
  if (xy && c.x === c.y)
    throw new Error("Select two distinct measurements or categorical variables.");
  if (paired) {
    const id = select(c.pairId, "id"),
      ids = new Set<string>();
    if (c.pairId === c.x || c.pairId === c.y)
      throw new Error("The unit ID must be distinct from both measurements.");
    for (const row of a.table.rows) {
      const key = row[id]!;
      if (isMissing(key) || ids.has(key))
        throw new Error(
          "Pairing IDs must be nonmissing and unique across all source rows. Long-format, repeated or duplicate IDs are not silently matched.",
        );
      ids.add(key);
    }
    if (!c.design.paired || c.design.comparison !== "paired")
      throw new Error(
        "Confirm that X and Y on each row belong to the same validated unit ID.",
      );
  }
  if (c.method === "welch" && c.groups.length !== 2)
    throw new Error(
      "Select exactly two independent groups; their displayed order defines A minus B.",
    );
  const selected = c.groups.length ? new Set(c.groups) : null;
  if (grouped) {
    const all = new Set(a.table.rows.map((r) => r[gi]!).filter((v) => !isMissing(v)));
    if (c.groups.some((v) => !all.has(v)))
      throw new Error("A selected group is absent from this dataset.");
    if (!selected && all.size > 8)
      throw new Error(
        "Select an explicit subset of at most eight groups; none are merged silently.",
      );
  }
  const counts = {
      total: a.profile.rows,
      missing: 0,
      invalid: 0,
      filtered: 0,
      included: 0,
    },
    records: AnalysisInput["records"] = [];
  for (const [i, row] of a.table.rows.entries()) {
    const required = [xi, ...(xy ? [yi] : []), ...(grouped ? [gi] : [])];
    if (required.some((j) => isMissing(row[j]!))) {
      counts.missing++;
      continue;
    }
    const x = category ? null : numericValue(row[xi]!),
      y = xy && !category ? numericValue(row[yi]!) : null;
    if (!category && (x === null || (xy && y === null))) {
      counts.invalid++;
      continue;
    }
    const group = grouped ? row[gi]! : "All observations";
    if (grouped && selected && !selected.has(group)) {
      counts.filtered++;
      continue;
    }
    records.push({
      row: i + 1,
      x,
      y,
      group,
      categoryX: category ? row[xi]! : "",
      categoryY: category ? row[yi]! : "",
    });
  }
  counts.included = records.length;
  return {
    version: "1.0",
    config: structuredClone(c),
    provenance: {
      datasetId: a.profile.id,
      source: structuredClone(a.profile.source),
      totalRows: a.profile.rows,
      columns: [
        ...new Set([
          xi,
          ...(xy ? [yi] : []),
          ...(grouped ? [gi] : []),
          ...(paired ? [select(c.pairId, "id")] : []),
        ]),
      ].map((i) => {
        const col = a.profile.columns[i]!;
        return { id: col.id, name: col.name, type: col.type };
      }),
      engineVersion: "1.0",
      inputVersion: "1.0",
      pairing: paired
        ? {
            columnId: c.pairId,
            sourceRowsValidated: a.profile.rows,
            format: "wide-one-row-per-id",
          }
        : null,
    },
    counts,
    records,
  };
}
