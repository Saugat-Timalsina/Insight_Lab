import { test, expect } from "vitest";
import { summarize, histogram } from "@/lib/statistics/numeric";
import {
  correlation,
  spearman,
  meanInterval,
  welch,
  paired,
  anova,
  chiSquare,
  supported,
} from "@/lib/analysis/statistics";
import { studentSurvival, regularizedBeta } from "@/lib/analysis/distributions";
import { parseCsv } from "@/lib/csv/parse";
import { profileTable } from "@/lib/profiling/profile";
import { prepareAnalysisInput } from "@/lib/analysis/input";
import { defaultAnalysis } from "@/content/statistical-methods";
test("fresh constants and perfect relationships retain honest unavailable inference", () => {
  const x = [7, 7, 7, 7, 7, 7],
    y = [2, 8, 3, 11, 5, 9];
  const s = summarize(x);
  expect(s.variance).toEqual({ available: true, value: 0 });
  expect(s.outliers.available).toBe(false);
  expect(meanInterval(x, 0.95).available).toBe(false);
  expect(correlation(x, y, 0.95).r.available).toBe(false);
  expect(spearman(x, y, 819271).p.available).toBe(false);
  const perfect = correlation([1, 2, 4, 5], [-3, -6, -12, -15], 0.95);
  expect(perfect.r.available && perfect.r.value).toBeCloseTo(-1, 14);
  expect(perfect.p.available).toBe(false);
  expect(() => welch([9, 9], [2, 2], 0.95)).toThrow(/zero observed variance/);
  expect(() => paired([3, 5, 9], [1, 3, 7], 0.95)).toThrow(/identical/);
});
test("fresh finite extremes and subnormals cannot silently become finite uncertainty", () => {
  const s = summarize([-1e308, 1e308]);
  expect(s.mean).toEqual({ available: true, value: 0 });
  expect(s.variance.available).toBe(false);
  expect(s.range.available).toBe(false);
  expect(summarize([1e-320, 2e-320, 4e-320]).mean.available).toBe(false);
  expect(() => supported([1e101])).toThrow(/Rescale/);
  expect(() => studentSurvival(2, 0)).toThrow();
  expect(() => regularizedBeta(1.1, 2, 3)).toThrow();
});
test("fresh hand-derived unequal ANOVA with one constant group", () => {
  const r = anova([
    [1, 1],
    [2, 3, 5],
  ]);
  expect(r.f).toBeCloseTo(4.2, 12);
  expect(r.ssBetween).toBeCloseTo(98 / 15, 12);
  expect(r.ssWithin).toBeCloseTo(14 / 3, 12);
  expect(r.eta2).toBeCloseTo(7 / 12, 12);
  expect(r.df1).toBe(1);
  expect(r.df2).toBe(3);
});
test("fresh sparse and degenerate contingency boundaries retain denominators", () => {
  const r = chiSquare([
    [0, 1, 0],
    [1, 0, 2],
  ]);
  expect(r.n).toBe(4);
  expect(r.p.available).toBe(false);
  expect(Number.isFinite(r.v)).toBe(true);
  expect(() =>
    chiSquare([
      [0, 0],
      [2, 3],
    ]),
  ).toThrow(/Zero margins/);
  expect(() => chiSquare([[2, 3]])).toThrow(/rectangular/);
  expect(() =>
    chiSquare([
      [2.5, 3],
      [4, 5],
    ]),
  ).toThrow(/integer/);
});
test("fresh pairing failure includes a duplicate ID whose measurement is missing", () => {
  const data = profileTable(parseCsv("unit_id,x,y\na,1.5,2.5\nb,2.5,3.5\na,,4.5"), {
      id: "audit-pair",
      name: "synthetic.csv",
      source: { kind: "local" },
      parseMs: 0,
    }),
    c = defaultAnalysis(data.profile);
  Object.assign(c, {
    method: "paired",
    objective: "compare",
    x: "c1",
    y: "c2",
    pairId: "c0",
  });
  Object.assign(c.design, { paired: true, comparison: "paired" });
  expect(() => prepareAnalysisInput(data, c)).toThrow(/unique across all source rows/);
});
test("fresh signed histogram boundary is right-open except its last bin", () => {
  const h = histogram([-0.3, 0, 0.3], 2);
  expect(h.available && h.value.map((b) => b.count)).toEqual([1, 2]);
  expect(h.available && h.value.reduce((n, b) => n + b.count, 0)).toBe(3);
});
