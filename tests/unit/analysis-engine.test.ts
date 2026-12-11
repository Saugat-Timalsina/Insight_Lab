import { describe, it, expect } from "vitest";
import { parseCsv } from "@/lib/csv/parse";
import { profileTable } from "@/lib/profiling/profile";
import {
  defaultAnalysis,
  statisticalMethods,
  recommendMethods,
} from "@/content/statistical-methods";
import { prepareAnalysisInput } from "@/lib/analysis/input";
import { analyze, inferenceGate } from "@/lib/analysis/engine";
import { analysisExport, analysisPage } from "@/lib/analysis/export";
import type { AnalysisConfig, StatisticalMethod } from "@/types/analysis";
const csv =
  "unit,group,before,after,category,response\n" +
  Array.from(
    { length: 48 },
    (_, i) =>
      `u${i + 1},${["A", "B", "C"][i % 3]},${(i % 7) + 1},${2 * ((i % 7) + 1) + (i % 3) - 1},${i % 2 ? "Left" : "Right"},${Math.floor(i / 2) % 2 ? "Yes" : "No"}`,
  ).join("\n");
const data = (text = csv) =>
  profileTable(parseCsv(text), {
    id: "stat-test",
    name: "private-filename.csv",
    source: { kind: "local" },
    parseMs: 0,
  });
function setup(method: StatisticalMethod, text = csv) {
  const a = data(text),
    c: AnalysisConfig = {
      ...defaultAnalysis(a.profile),
      method,
      x: method === "chi-square" ? "c4" : "c2",
      y: method === "chi-square" ? "c5" : "c3",
      group: ["welch", "anova"].includes(method) ? "c1" : "",
      groups: method === "welch" ? ["A", "B"] : [],
      pairId: method === "paired" ? "c0" : "",
      design: {
        study: "observational",
        units: "independent",
        sampling: "probability",
        aligned: true,
        paired: true,
        measurement: true,
        equalVariance: true,
        distribution: true,
        linear: true,
        comparison: method === "paired" ? "paired" : "independent",
      },
    };
  return { a, c };
}
function finiteTree(value: unknown): void {
  if (typeof value === "number") expect(Number.isFinite(value)).toBe(true);
  else if (Array.isArray(value)) value.forEach(finiteTree);
  else if (value && typeof value === "object") Object.values(value).forEach(finiteTree);
}
describe("source-preserving statistical input and contract", () => {
  it.each(statisticalMethods.map((m) => [m.id] as const))(
    "runs %s with finite typed results and a preserved source",
    (method) => {
      const { a, c } = setup(method),
        before = structuredClone(a.table.rows),
        input = prepareAnalysisInput(a, c),
        r = analyze(input);
      expect(r.result.unavailable).toBeNull();
      expect(r.result.schemaVersion).toBe("1.0");
      expect(r.result.measures.length).toBeGreaterThan(1);
      expect(r.result.graphics.length).toBeGreaterThan(0);
      expect(
        r.result.counts.included +
          r.result.counts.missing +
          r.result.counts.invalid +
          r.result.counts.filtered,
      ).toBe(a.profile.rows);
      expect(a.table.rows).toEqual(before);
      expect(analyze(input)).toEqual(r);
      finiteTree(r);
    },
  );
  it("matches independently counted pairwise exclusions and rejects duplicate IDs even on excluded rows", () => {
    const text = "unit,group,x,y\nu1,A,1,2\nu2,A,,3\nu3,B,3,\nu4,B,4,5\nu5,C,5,9",
      { a, c } = setup("paired", text);
    c.x = "c2";
    c.y = "c3";
    const input = prepareAnalysisInput(a, c);
    expect(input.counts).toEqual({
      total: 5,
      included: 3,
      missing: 2,
      invalid: 0,
      filtered: 0,
    });
    expect(input.records.map((r) => r.row)).toEqual([1, 4, 5]);
    expect(input.provenance.pairing?.sourceRowsValidated).toBe(5);
    expect(() => prepareAnalysisInput(data(text.replace("u2,A", "u1,A")), c)).toThrow(
      /unique/,
    );
    expect(() => prepareAnalysisInput(data(text.replace("u2,A", ",A")), c)).toThrow(
      /nonmissing/,
    );
  });
  it("accounts for explicit group filtering and requires valid measurement selectors", () => {
    const { a, c } = setup("welch");
    expect(prepareAnalysisInput(a, c).counts).toEqual({
      total: 48,
      included: 32,
      missing: 0,
      invalid: 0,
      filtered: 16,
    });
    expect(() => prepareAnalysisInput(a, { ...c, groups: [] })).toThrow(/exactly two/);
    expect(() => prepareAnalysisInput(a, { ...c, groups: ["__proto__", "A"] })).toThrow(
      /absent/,
    );
    expect(() => prepareAnalysisInput(a, { ...c, x: "c0" })).toThrow(/numeric/);
    expect(() => prepareAnalysisInput(a, { ...c, y: c.x, method: "pearson" })).toThrow(
      /distinct/,
    );
  });
  it("withholds inference for unknown/clustered designs while retaining estimates", () => {
    const { a, c } = setup("pearson");
    c.design.units = "clustered";
    const r = analyze(prepareAnalysisInput(a, c)).result;
    expect(r.measures.find((m) => m.id === "r")!.value.available).toBe(true);
    expect(r.measures.find((m) => m.id === "p")!.value.available).toBe(false);
    expect(r.intervals.every((i) => !i.bounds.available)).toBe(true);
    for (const flag of ["measurement", "distribution", "aligned"] as const) {
      const cfg = setup("pearson").c;
      cfg.design[flag] = false;
      expect(inferenceGate(cfg)).not.toBeNull();
    }
  });
  it("does not silently approve ANOVA or pair unrelated measurements", () => {
    const { a, c } = setup("anova");
    c.design.equalVariance = false;
    const r = analyze(prepareAnalysisInput(a, c)).result;
    expect(r.measures.find((v) => v.id === "eta2")!.value.available).toBe(true);
    expect(r.measures.find((v) => v.id === "p")!.value.available).toBe(false);
    const pair = setup("paired");
    pair.c.design.paired = false;
    expect(() => prepareAnalysisInput(pair.a, pair.c)).toThrow(/Confirm/);
  });
  it("shows sparse expected counts without an asymptotic p-value", () => {
    const { a, c } = setup(
      "chi-square",
      "unit,group,before,after,category,response\nu1,A,1,2,Left,Yes\nu2,B,3,4,Right,No",
    );
    const r = analyze(prepareAnalysisInput(a, c)).result;
    expect(r.measures.find((v) => v.id === "cramers-v")!.value).toEqual({
      available: true,
      value: 1,
    });
    expect(r.measures.find((v) => v.id === "p")!.value.available).toBe(false);
    expect(r.tables[0]!.total).toBe(4);
    expect(r.warnings.join(" ")).toContain("Sparse");
  });
  it("handles insufficient and perfect-fit samples without fabricated uncertainty", () => {
    const { a, c } = setup(
      "regression",
      "unit,group,before,after\nu1,A,1,3\nu2,A,2,5\nu3,B,3,7",
    );
    const r = analyze(prepareAnalysisInput(a, c)).result;
    expect(r.measures.find((v) => v.id === "slope")!.value).toEqual({
      available: true,
      value: 2,
    });
    expect(r.measures.find((v) => v.id === "p")!.value.available).toBe(false);
    expect(r.intervals.every((v) => !v.bounds.available)).toBe(true);
    const p = { ...c, method: "pearson" as const };
    const input = prepareAnalysisInput(a, p);
    input.records = input.records.slice(0, 1);
    input.counts = { total: 3, missing: 2, invalid: 0, filtered: 0, included: 1 };
    const tiny = analyze(input).result;
    expect(tiny.measures.find((v) => v.id === "df")!.value.available).toBe(false);
    finiteTree(tiny);
  });
  it("validates config/payload bounds and keeps complete numerical tables off the bounded reply", () => {
    const { a, c } = setup("regression"),
      input = prepareAnalysisInput(a, c);
    for (const seed of [0, NaN, 2147483647])
      expect(() => prepareAnalysisInput(a, { ...c, seed })).toThrow();
    expect(() => prepareAnalysisInput(a, { ...c, confidence: 0.5 as 0.95 })).toThrow();
    expect(() =>
      analyze({ ...input, records: [...input.records, input.records[0]!] }),
    ).toThrow();
    expect(() =>
      analyze({ ...input, provenance: { ...input.provenance, totalRows: 1 } }),
    ).toThrow();
    expect(() =>
      analyze({
        ...input,
        records: input.records.map((r, i) => (i === 0 ? { ...r, x: null } : r)),
      }),
    ).toThrow();
    const r = analyze(input),
      table = r.result.tables[0]!;
    expect(table.rows).toHaveLength(20);
    expect(table.total).toBe(48);
    expect(analysisPage(r, table.id, 20).rows).toHaveLength(20);
    expect(() => analysisPage(r, table.id, -1)).toThrow();
  });
  it("exports applied settings, full derived tables, exclusions, assumptions and safe text", () => {
    const { a, c } = setup("welch", csv.replaceAll(",A,", ",=HYPERLINK(1),"));
    c.groups = ["=HYPERLINK(1)", "B"];
    const p = analyze(prepareAnalysisInput(a, c)),
      json = JSON.parse(analysisExport(p, "json").text),
      csvText = analysisExport(p, "csv").text;
    expect(json.config).toEqual(c);
    expect(json.counts.filtered).toBe(16);
    expect(
      json.provenance.columns.some((v: { name: string }) => v.name === "before"),
    ).toBe(true);
    expect(json.provenance).not.toHaveProperty("name");
    expect(analysisExport(p, "json").text).not.toContain("private-filename.csv");
    expect(csvText).toContain("' =HYPERLINK".replace("' ", "'"));
    expect(json.warnings).toBeDefined();
    expect(json.assumptions.length).toBeGreaterThan(0);
    expect(json.graphics).toBeUndefined();
  });
});
describe("explainable method selection", () => {
  it("maps each research objective to candidates without asserting approval", () => {
    const { a, c } = setup("descriptive");
    for (const [objective, expected] of [
      ["describe", "descriptive"],
      ["associate", "pearson"],
      ["predict", "regression"],
      ["categorical", "chi-square"],
    ] as const) {
      const r = recommendMethods({ ...c, objective }, a.profile);
      expect(r.methods.map((v) => v.id)).toContain(expected);
      expect(r.cautions.join(" ")).toContain("not methodological approval");
      expect(
        r.methods.every(
          (m) => !!m.assumptions && !!m.alternatives && !!m.limits && !!m.question,
        ),
      ).toBe(true);
    }
  });
  it("uses explicitly supplied comparison structure and selected group count", () => {
    const { a, c } = setup("welch");
    c.objective = "compare";
    expect(recommendMethods(c, a.profile).methods[0]!.id).toBe("welch");
    c.groups = ["A", "B", "C"];
    expect(recommendMethods(c, a.profile).methods[0]!.id).toBe("anova");
    c.design.comparison = "paired";
    expect(recommendMethods(c, a.profile).methods[0]!.id).toBe("paired");
    c.design.comparison = "unknown";
    c.groups = [];
    expect(recommendMethods(c, a.profile).methods).toHaveLength(3);
  });
});
