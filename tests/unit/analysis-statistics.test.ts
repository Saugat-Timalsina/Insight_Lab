import { describe, it, expect } from "vitest";
import fixtures from "../fixtures/statistics-reference.json";
import * as distributions from "@/lib/analysis/distributions";
import {
  welch,
  paired,
  regression,
  correlation,
  spearman,
  anova,
  chiSquare,
  ranks,
  meanInterval,
  val,
} from "@/lib/analysis/statistics";
const near = (actual: number, expected: number) =>
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(
    2e-10 + Math.abs(expected) * 2e-9,
  );
describe("independent SciPy distribution references", () => {
  for (const [i, c] of fixtures.probabilities.entries())
    it(`${c.kind} reference ${i}: ${c.args}`, () => {
      const fn = distributions[c.kind as keyof typeof distributions] as (
        ...args: number[]
      ) => number;
      const actual = fn(...c.args);
      near(actual, c.expected);
      if (c.kind.endsWith("Survival") && c.expected > 0 && c.expected < 0.5)
        expect(Math.abs(actual - c.expected) / c.expected).toBeLessThan(3e-8);
    });
  it("matches independent closed forms for Cauchy, exponential and F(1,1) tails", () => {
    for (const x of [0, 0.1, 1, 10]) {
      near(distributions.studentSurvival(x, 1), 0.5 - Math.atan(x) / Math.PI);
      near(distributions.chiSurvival(x, 2), Math.exp(-x / 2));
      near(distributions.fSurvival(x, 1, 1), 1 - (2 * Math.atan(Math.sqrt(x))) / Math.PI);
    }
  });
  it("rejects invalid distribution inputs rather than returning NaN", () => {
    for (const call of [
      () => distributions.logGamma(0),
      () => distributions.regularizedBeta(-1, 1, 1),
      () => distributions.studentSurvival(Infinity, 2),
      () => distributions.studentCritical(0.5, 2),
      () => distributions.fSurvival(-1, 2, 3),
      () => distributions.chiSurvival(2, 0),
      () => distributions.gammaSurvival(0, 1),
    ])
      expect(call).toThrow();
  });
});
describe("independent SciPy method references", () => {
  for (const [i, c] of fixtures.methods.entries())
    it(`${c.kind} reference ${i}`, () => {
      const f = c as unknown as {
        kind: string;
        a: number[];
        b: number[];
        x: number[];
        y: number[];
        groups: number[][];
        observed: number[][];
        expected: Record<string, number | number[][]>;
      };
      let actual: Record<string, unknown> = {};
      if (f.kind === "welch") actual = welch(f.a, f.b, 0.95);
      if (f.kind === "paired") actual = paired(f.a, f.b, 0.95);
      if (f.kind === "regression") actual = regression(f.x, f.y, 0.95);
      if (f.kind === "pearson") actual = correlation(f.x, f.y, 0.95);
      if (f.kind === "spearman") actual = spearman(f.x, f.y, 1);
      if (f.kind === "anova") actual = anova(f.groups);
      if (f.kind === "chiSquare") actual = chiSquare(f.observed);
      for (const [key, expected] of Object.entries(f.expected)) {
        if (key === "expected") {
          const values = actual[key] as number[][];
          (expected as number[][]).forEach((r, i) =>
            r.forEach((v, j) => near(values[i]![j]!, v)),
          );
          continue;
        }
        const a =
          key === "lower" || key === "upper"
            ? (actual.ci as { available: true; value: { lower: number; upper: number } })
                .value[key]
            : typeof actual[key] === "object"
              ? val(actual[key] as { available: true; value: number })
              : (actual[key] as number);
        near(a, expected as number);
      }
    });
  it("matches a hand-derived paired/mean interval and average-rank fixture", () => {
    expect(ranks([10, 20, 20, 40]).rank).toEqual([1, 2.5, 2.5, 4]);
    const p = paired([2, 4, 7], [1, 2, 3], 0.95);
    near(p.difference, 7 / 3);
    near(p.dz, 7 / 3 / Math.sqrt(7 / 3));
    const ci = meanInterval([1, 2, 3, 4, 5], 0.95);
    expect(ci.available).toBe(true);
    if (ci.available) {
      near(ci.value.lower, 1.036756838522439);
      near(ci.value.upper, 4.9632431614775605);
    }
  });
  it("handles constants, inadequate samples and degenerate perfect fits", () => {
    expect(() => welch([1], [2, 3], 0.95)).toThrow();
    expect(() => welch([1, 1], [2, 2], 0.95)).toThrow();
    expect(() => paired([1, 2], [0, 1], 0.95)).toThrow();
    expect(() => regression([1, 1, 1], [1, 2, 3], 0.95)).toThrow();
    const perfect = regression([1, 2, 3], [3, 5, 7], 0.95);
    expect(perfect.slope).toBe(2);
    expect(perfect.p.available).toBe(false);
    expect(correlation([1, 2, 3], [3, 2, 1], 0.95).ci.available).toBe(false);
    expect(spearman([1, 1, 1], [1, 2, 3], 1).rho.available).toBe(false);
    expect(() =>
      anova([
        [1, 1],
        [2, 2],
      ]),
    ).toThrow();
  });
  it("withholds sparse chi-square inference but retains its effect size", () => {
    const r = chiSquare([
      [1, 0],
      [0, 1],
    ]);
    expect(r.p.available).toBe(false);
    expect(r.v).toBe(1);
    expect(() =>
      chiSquare([
        [0, 0],
        [1, 2],
      ]),
    ).toThrow();
    expect(() =>
      chiSquare([
        [1.5, 2],
        [3, 4],
      ]),
    ).toThrow();
  });
  it("calibrates seeded Monte Carlo p against an independently enumerated 9! SciPy reference", () => {
    const f = fixtures.permutationReference;
    const r = spearman(f.x, f.y, 20261209);
    near(val(r.rho), f.rho);
    expect(Math.abs(val(r.p) - f.p)).toBeLessThan(
      5 * Math.sqrt((f.p * (1 - f.p)) / 4999) + 1 / 5000,
    );
  });
  it("retains Welch and ANOVA results under a large exactly representable translation", () => {
    const a = [1, 2, 5, 7],
      b = [3, 4, 8, 12, 16],
      base = welch(a, b, 0.95),
      translated = welch(
        a.map((v) => v + 1e12),
        b.map((v) => v + 1e12),
        0.95,
      );
    near(translated.difference, base.difference);
    near(translated.t, base.t);
    const groups = [a, b, [5, 6, 8, 9, 14]],
      x = anova(groups),
      y = anova(groups.map((g) => g.map((v) => v + 1e12)));
    near(x.f, y.f);
    near(x.eta2, y.eta2);
  });
  it("replays seeded rank permutations and distinguishes exact from asymptotic inference", () => {
    const x = Array.from({ length: 30 }, (_, i) => i),
      y = x.map((i) => (i * 7) % 31),
      a = spearman(x, y, 123);
    expect(a).toEqual(spearman(x, y, 123));
    expect(a.permutations).toBe(4999);
    expect(val(a.p)).toBeGreaterThanOrEqual(1 / 5000);
    expect(spearman([1, 2, 3], [1, 2, 3], 1).permutations).toBe(6);
    const large = Array.from({ length: 501 }, (_, i) => i);
    expect(
      spearman(
        large,
        large.map((i) => (i * 7) % 503),
        1,
      ).procedure,
    ).toContain("Large-sample");
  });
  it("returns safe failures outside numeric limits and retains large-offset slope accuracy", () => {
    for (const scale of [1e-150, 1e150])
      expect(() =>
        regression(
          [1, 2, 3].map((v) => v * scale),
          [1, 3, 4],
          0.95,
        ),
      ).toThrow();
    expect(() => regression([1e16, 1e16 + 2, 1e16 + 4], [1, 2, 3], 0.95)).toThrow();
    const r = regression([1e12 + 1, 1e12 + 2, 1e12 + 3], [3, 5, 7], 0.95);
    near(r.slope, 2);
    near(r.intercept, 1 - 2e12);
  });
});
