import { test, expect, afterAll } from "vitest";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import fixture from "../fixtures/phase10-reference.json";
import examples from "@/content/verification-examples.json";
import { summarize, histogram } from "@/lib/statistics/numeric";
import {
  correlation,
  spearman,
  regression,
  welch,
  paired,
  anova,
  chiSquare,
  meanInterval,
} from "@/lib/analysis/statistics";
import { parseCsv } from "@/lib/csv/parse";
import { profileTable, columnDetail } from "@/lib/profiling/profile";
import { defaultSpec } from "@/lib/visualization/recommendations";
import { prepareChart, chartPage } from "@/lib/visualization/transform";
import { defaultAnalysis } from "@/content/statistical-methods";
import { prepareAnalysisInput } from "@/lib/analysis/input";
import { analyze } from "@/lib/analysis/engine";
import type { StatisticalMethod } from "@/types/analysis";
type Reference = {
  id: string;
  kind: string;
  x?: number[];
  y?: number[];
  groups?: number[][];
  table?: number[][];
  recipe?: { start: number; step: number; n: number };
  expected: Record<string, number>;
  sparse?: boolean;
};
const workedChecks: { id: string; field: string; expected: number; actual: number }[] =
  [];
const charts: unknown[] = [];
const rows: {
  id: string;
  field: string;
  expected: number;
  actual: number;
  absoluteError: number;
  relativeError: number;
  pass: boolean;
}[] = [];
function compare(id: string, field: string, actual: number, expected: number) {
  const error = Math.abs(actual - expected),
    relativeError = error / Math.max(Math.abs(expected), 1e-300),
    pass = Number.isFinite(actual) && (error <= 1e-11 || relativeError <= 2e-8);
  rows.push({ id, field, expected, actual, absoluteError: error, relativeError, pass });
  expect(pass, `${id}.${field}: actual ${actual}, independent ${expected}`).toBe(true);
}
for (const f of fixture.methods as unknown as Reference[])
  test(`fresh independent reference: ${f.id}`, () => {
    const x = f.recipe
        ? Array.from(
            { length: f.recipe.n },
            (_, i) => f.recipe!.start + i * f.recipe!.step,
          )
        : (f.x ?? []),
      y = f.y ?? [];
    let out: Record<string, number> = {};
    if (f.kind === "summary") {
      for (const [k, v] of Object.entries(summarize(x)))
        if (typeof v === "object" && v && v.available && typeof v.value === "number")
          out[k] = v.value;
    } else if (f.kind === "mean-ci") {
      const a = meanInterval(x, 0.95);
      expect(a.available).toBe(true);
      if (a.available) out = a.value;
    } else if (f.kind === "pearson") {
      const a = correlation(x, y, 0.95);
      out = {
        r: a.r.available ? a.r.value : NaN,
        p: a.p.available ? a.p.value : NaN,
        ...(a.ci.available ? a.ci.value : {}),
      };
    } else if (f.kind === "spearman") {
      const a = spearman(x, y, 20261218);
      out = {
        rho: a.rho.available ? a.rho.value : NaN,
        p: a.p.available ? a.p.value : NaN,
      };
    } else if (f.kind === "regression") {
      const a = regression(x, y, 0.95);
      out = {
        slope: a.slope,
        intercept: a.intercept,
        r2: a.r2.available ? a.r2.value : NaN,
        p: a.p.available ? a.p.value : NaN,
        slopeSE: a.slopeSE,
        ...(a.slopeCI.available ? a.slopeCI.value : {}),
      };
    } else if (f.kind === "welch" || f.kind === "paired") {
      const a = f.kind === "welch" ? welch(x, y, 0.95) : paired(x, y, 0.95);
      out = { ...a, ...(a.ci.available ? a.ci.value : {}) } as unknown as Record<
        string,
        number
      >;
    } else if (f.kind === "anova") out = anova(f.groups!);
    else if (f.kind === "chi") {
      const a = chiSquare(f.table!);
      expect(a.sparse).toBe(f.sparse);
      if (f.sparse) expect(a.p.available).toBe(false);
      out = { stat: a.stat, df: a.df, v: a.v, p: a.p.available ? a.p.value : NaN };
    } else throw new Error("Unhandled reference kind");
    for (const [field, expected] of Object.entries(f.expected))
      compare(f.id, field, out[field]!, expected);
  });
const profile = (csv: string) =>
  profileTable(parseCsv(csv), {
    id: "phase10-reference",
    name: "original-synthetic.csv",
    source: { kind: "synthetic", exampleId: "phase10" },
    parseMs: 0,
  });
for (const example of examples.examples)
  test(`worked download survives the actual analysis pipeline: ${example.id}`, () => {
    const csv = readFileSync(`public/verification/${example.id}.csv`, "utf8");
    expect(csv).toBe(
      example.columns.join(",") +
        "\n" +
        example.rows.map((r) => r.join(",")).join("\n") +
        "\n",
    );
    const a = profile(csv),
      before = structuredClone(a.table);
    expect(a.profile.rows).toBe(example.rows.length);
    expect(a.profile.missing).toBe(0);
    expect(a.profile.duplicates).toBe(0);
    const c = defaultAnalysis(a.profile);
    c.method = (
      { measurements: "descriptive", shade: "pearson", paired: "paired" } as Record<
        string,
        StatisticalMethod
      >
    )[example.id]!;
    c.x = "c1";
    c.y = "c2";
    c.pairId = example.id === "paired" ? "c0" : "";
    c.design = {
      study: "observational",
      units: "independent",
      sampling: "probability",
      measurement: true,
      distribution: true,
      linear: true,
      aligned: true,
      paired: true,
      equalVariance: true,
      comparison: example.id === "paired" ? "paired" : "independent",
    };
    const result = analyze(prepareAnalysisInput(a, c)).result;
    const fields =
      example.id === "measurements"
        ? ["mean", "median", "sd"]
        : example.id === "shade"
          ? ["r"]
          : ["difference", "t", "df", "p", "dz"];
    for (const field of fields) {
      const actual = result.measures.find((m) => m.id === field)?.value;
      expect(actual?.available, field).toBe(true);
      if (actual?.available)
        workedChecks.push({
          id: example.id,
          field,
          expected: (example.expected as Record<string, number>)[field]!,
          actual: actual.value,
        });
      if (actual?.available)
        expect(actual.value).toBeCloseTo(
          (example.expected as Record<string, number>)[field]!,
          8,
        );
    }
    expect(a.table).toEqual(before);
  });
test("manual sample/population SD and Type 7 have distinct meanings", () => {
  const s = summarize([2, 4, 4, 6]);
  expect(s.sd.available && s.sd.value).toBeCloseTo(Math.sqrt(8 / 3), 13);
  expect(s.sd.available && s.sd.value).not.toBe(Math.sqrt(2));
  expect(s.q1.available && s.q1.value).toBe(3.5);
  expect(s.q3.available && s.q3.value).toBe(4.5);
});
test("inference guards survive insufficient, constant, degenerate and unsupported inputs", () => {
  expect(summarize([]).mean.available).toBe(false);
  expect(summarize([4]).sd.available).toBe(false);
  expect(correlation([2, 2, 2, 2], [1, 2, 3, 4], 0.95).r.available).toBe(false);
  expect(correlation([1, 2, 3, 4], [2, 4, 6, 8], 0.95).p.available).toBe(false);
  expect(meanInterval([4], 0.95).available).toBe(false);
  expect(meanInterval([4, 4], 0.95).available).toBe(false);
  expect(() => welch([1], [2, 3], 0.95)).toThrow();
  expect(() => paired([1, 2], [2], 0.95)).toThrow();
  expect(() => paired([1, 2], [2, 3], 0.95)).toThrow();
  expect(() => welch([1e101, 2e101], [1, 2], 0.95)).toThrow(/magnitudes/);
});
const csv =
  "date,group,x,y\n2026-12-01,A,2,8\n2026-12-01,A,4,6\n2026-12-03,B,4,4\n2026-12-03,B,6,2\n2026-12-04,B,,1\n2026-12-05,B,10,\n2026-12-01,A,4,6\n2026-12-01,A,4,6";
for (const kind of ["scatter", "histogram", "bar", "box", "line", "heatmap"] as const)
  test(`fresh hand-counted transformation: ${kind}`, () => {
    const a = profile(csv),
      before = structuredClone(a.table),
      s = defaultSpec(a.profile, kind);
    Object.assign(s, {
      x: kind === "bar" ? "c1" : kind === "line" ? "c0" : "c2",
      y: kind === "bar" ? "c2" : "c3",
      group: "",
      columns: ["c2", "c3"],
      aggregation: kind === "bar" || kind === "line" ? "mean" : "none",
      bins: 4,
    });
    const p = prepareChart(a, s),
      m = chartPage(p, 0);
    expect(m.unavailable).toBeNull();
    charts.push({ kind, counts: m.counts, plot: m.plot });
    expect(m.counts.total).toBe(8);
    expect(a.profile.missing).toBe(2);
    expect(a.profile.duplicates).toBe(2);
    expect(a.table).toEqual(before);
    if (m.plot?.kind === "scatter") {
      expect(m.counts.eligible).toBe(6);
      expect(p.rows).toHaveLength(6);
    }
    if (m.plot?.kind === "histogram")
      expect(m.plot.bins.map((b) => b.count)).toEqual([1, 4, 1, 1]);
    if (m.plot?.kind === "bar") {
      expect(m.plot.items.map((b) => b.n)).toEqual([4, 3]);
      expect(m.plot.items[0]!.value).toBeCloseTo(3.5, 12);
      expect(m.plot.items[1]!.value).toBeCloseTo(20 / 3, 12);
    }
    if (m.plot?.kind === "box") {
      expect(m.plot.items[0]!.q1).toBe(4);
      expect(m.plot.items[0]!.q3).toBe(5);
      expect(
        m.plot.items[0]!.outlierCount.available && m.plot.items[0]!.outlierCount.value,
      ).toBe(2);
    }
    if (m.plot?.kind === "line") {
      expect(m.plot.series[0]!.points[0]!.value).toBe(6.5);
      expect(m.plot.series[0]!.points[1]!.value).toBe(3);
      expect(m.plot.series[0]!.points[1]!.gapBefore).toBe(true);
    }
    if (m.plot?.kind === "heatmap")
      expect(m.plot.cells.find((v) => v.i === 0 && v.j === 1)!.n).toBe(6);
  });
test("mixed text is preserved and inspected explicitly; malformed selection is rejected", () => {
  const a = profile("unit,x\nu1,2\nu2,NA\nu3,\nu4,4");
  expect(a.profile.columns[1]!.type).toBe("mixed");
  const d = columnDetail(a, "c1", 0);
  expect(d.numeric.valid).toBe(2);
  expect(d.numeric.missing).toBe(1);
  expect(d.numeric.invalid).toBe(1);
  const c = defaultAnalysis(a.profile);
  c.x = "does-not-exist";
  expect(() => prepareAnalysisInput(a, c)).toThrow();
  const bins = histogram([2, 4, 4, 6], 2);
  expect(bins.available && bins.value.map((b) => b.count)).toEqual([1, 3]);
});
afterAll(async () => {
  if (process.env.INSIGHTLAB_PHASE10_EVIDENCE !== "1") return;
  mkdirSync("docs/phase-10/evidence", { recursive: true });
  const prettier = await import("prettier");
  const options = await prettier.resolveConfig(
    "docs/phase-10/evidence/statistical-comparisons.json",
  );
  writeFileSync(
    "docs/phase-10/evidence/statistical-comparisons.json",
    await prettier.format(
      JSON.stringify(
        {
          date: "2026-12-18",
          reference: fixture.provenance,
          tolerance: { absolute: 1e-11, relative: 2e-8 },
          comparisons: rows.length,
          workedPipeline: workedChecks,
          charts,
          failed: rows.filter((r) => !r.pass),
          rows,
        },
        null,
        2,
      ),
      { ...options, parser: "json" },
    ),
  );
});
