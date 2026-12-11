import { describe, it, expect } from "vitest";
import { experiments, initialConfig } from "@/content/experiments";
import {
  random,
  value,
  ols,
  mean,
  population,
  weightedSample,
  MAX_SEED,
} from "@/lib/simulations/core";
import {
  runExperiment,
  simpsonPoints,
  sensitivityRows,
  presentationPoints,
  missingProbabilities,
  familyProbability,
  familyRates,
  causalOutcome,
} from "@/lib/simulations/models";
import { formatValue } from "@/lib/visualization/svg";
import { pearson } from "@/lib/visualization/statistics";
import type { ExperimentId } from "@/types/experiments";
const run = (
  id: ExperimentId,
  p: Record<string, number | string> = {},
  seed = 20261209,
) =>
  runExperiment({
    ...initialConfig(id),
    seed,
    parameters: { ...initialConfig(id).parameters, ...p },
  });
const metric = (r: ReturnType<typeof run>, label: string) => {
  const m = r.metrics.find((v) => v.label === label);
  if (!m) throw new Error(label);
  return value(m.value);
};
function finiteTree(v: unknown): void {
  if (typeof v === "number") expect(Number.isFinite(v)).toBe(true);
  else if (Array.isArray(v)) v.forEach(finiteTree);
  else if (v && typeof v === "object") Object.values(v).forEach(finiteTree);
}
describe("versioned seeded framework", () => {
  it("matches five published Park–Miller minimal-standard reference states from seed 1", () => {
    const rng = random(1);
    expect(Array.from({ length: 5 }, () => Math.round(rng() * 2147483647))).toEqual([
      16807, 282475249, 1622650073, 984943658, 1144108930,
    ]);
  });
  it("keeps streams deterministic, separate and inside the open unit interval", () => {
    for (const seed of [1, 20261209, MAX_SEED]) {
      const a = random(seed),
        b = random(seed);
      for (let i = 0; i < 100; i++) {
        const u = a();
        expect(u).toBe(b());
        expect(u).toBeGreaterThan(0);
        expect(u).toBeLessThan(1);
      }
      expect(random(seed, 1)()).not.toBe(random(seed, 2)());
    }
  });
  it.each(experiments.map((d) => [d.id] as const))(
    "replays %s exactly and leaves the input immutable",
    (id) => {
      const config = initialConfig(id),
        before = JSON.stringify(config),
        a = runExperiment(config);
      expect(runExperiment(config)).toEqual(a);
      expect(JSON.stringify(config)).toBe(before);
      expect(a.version).toBe("1.0");
      expect(a.charts.length + a.tables.length).toBeGreaterThan(0);
      finiteTree(a);
    },
  );
  it.each(experiments.map((d) => [d.id] as const))(
    "validates every bounded numeric and categorical control in %s",
    (id) => {
      const d = experiments.find((d) => d.id === id)!;
      for (const c of d.controls) {
        if (c.options) {
          for (const option of c.options) finiteTree(run(id, { [c.key]: option }));
          expect(() => run(id, { [c.key]: "<script>" })).toThrow();
        } else {
          for (const boundary of [c.min!, c.max!])
            finiteTree(run(id, { [c.key]: boundary }));
          for (const invalid of [
            c.min! - c.step!,
            c.max! + c.step!,
            NaN,
            Infinity,
            `${c.initial}`,
          ])
            expect(() => run(id, { [c.key]: invalid })).toThrow();
        }
      }
    },
  );
  it.each(experiments.map((d) => [d.id] as const))(
    "handles simultaneous extremes and endpoint seeds for %s",
    (id) => {
      const d = experiments.find((d) => d.id === id)!;
      for (const max of [false, true]) {
        const parameters = Object.fromEntries(
          d.controls.map((c) => [
            c.key,
            c.options
              ? c.options[max ? c.options.length - 1 : 0]!
              : max
                ? c.max!
                : c.min!,
          ]),
        );
        finiteTree(runExperiment({ id, seed: max ? MAX_SEED : 1, parameters }));
      }
    },
  );
  it("rejects malformed configs and prototype keys without evaluating text", () => {
    for (const seed of [0, -1, 1.1, Infinity, MAX_SEED + 1])
      expect(() => run("simpson", {}, seed)).toThrow();
    expect(() =>
      runExperiment({ ...initialConfig("simpson"), id: "__proto__" as ExperimentId }),
    ).toThrow();
    expect(() =>
      runExperiment({
        ...initialConfig("simpson"),
        parameters: { ...initialConfig("simpson").parameters, extra: 1 },
      }),
    ).toThrow();
    expect(() => run("simpson", { n: 41 })).toThrow();
  });
});
describe("independent numeric references", () => {
  it("preserves significant digits in small thresholds and stable group encodings", () => {
    expect(formatValue(0.0025)).toBe("0.0025");
    expect(
      run("simpson").charts.map((c) =>
        c.model.plot?.kind === "scatter" ? c.model.plot.groups : [],
      ),
    ).toEqual([
      ["A", "B"],
      ["A", "B"],
      ["A", "B"],
    ]);
    expect(formatValue(0.049999)).toBe("0.049999");
    const r = run("confounding");
    expect(
      r.charts.map((c) => (c.model.plot?.kind === "scatter" ? c.model.plot.groups : [])),
    ).toEqual([
      ["Z = 0", "Z = 1"],
      ["Z = 0", "Z = 1"],
    ]);
    const selected = run("misleading", { mode: "Selective observations" }).charts[1]!
      .model.plot;
    expect(selected?.kind === "scatter" ? selected.groups : []).toEqual(["A", "B", "C"]);
    const comparison = run("multiple").charts[1]!.model;
    expect(comparison.counts.eligible).toBe(1000);
    expect(comparison.counts.displayed).toBe(4);
  });
  it("fits y = 2x + 1 and rejects insufficient, constant or nonfinite X", () => {
    const fit = ols([0, 1, 2], [1, 3, 5]);
    expect(value(fit.slope)).toBe(2);
    expect(value(fit.intercept)).toBe(1);
    expect(value(fit.r2)).toBeCloseTo(1, 12);
    for (const [x, y] of [
      [
        [1, 2],
        [2, 3],
      ],
      [
        [1, 1, 1],
        [1, 2, 3],
      ],
      [
        [1, 2, Infinity],
        [1, 2, 3],
      ],
      [
        [1, 2, 3],
        [1, 2],
      ],
    ])
      expect(ols(x!, y!).slope.available).toBe(false);
  });
  it("matches a six-point Simpson reversal with hand-derived pooled covariance", () => {
    const p = simpsonPoints(1, 3, 3, 4, 1, 0);
    expect(p.map((v) => v.x)).toEqual([-5, -4, -3, 3, 4, 5]);
    expect(p.map((v) => v.y)).toEqual([3, 4, 5, -5, -4, -3]);
    expect(
      value(
        pearson(
          p.map((v) => v.x),
          p.map((v) => v.y),
        ),
      ),
    ).toBeCloseTo(-0.92, 12);
    expect(
      value(
        ols(
          p.map((v) => v.x),
          p.map((v) => v.y),
        ).slope,
      ),
    ).toBeCloseTo(-0.92, 12);
    for (const g of ["A", "B"]) {
      const s = p.filter((v) => v.group === g);
      expect(
        value(
          pearson(
            s.map((v) => v.x),
            s.map((v) => v.y),
          ),
        ),
      ).toBeCloseTo(1, 12);
    }
  });
  it("has the intended canonical reversal and can deliberately remove it", () => {
    const r = run("simpson");
    expect(metric(r, "Group A r")).toBeCloseTo(1);
    expect(metric(r, "Group B r")).toBeCloseTo(1);
    expect(metric(r, "Combined r")).toBeLessThan(0);
    expect(run("simpson", { separation: 0 }).observations.join(" ")).toContain(
      "do not produce",
    );
  });
  it("preserves population truth, samples without replacement, and matches SRS at equal weights", () => {
    const pop = population(1, 40);
    expect(value(mean(pop.map((v) => v.y)))).toBeCloseTo(48, 12);
    expect(pop.filter((v) => v.group === "A")).toHaveLength(800);
    const sample = weightedSample(pop, 100, 1, random(20));
    expect(new Set(sample.map((v) => v.id)).size).toBe(100);
    expect(sample).toEqual(weightedSample(pop, 100, 1, random(20)));
    const srs = run("sampling", { trials: 20 }),
      equal = run("sampling", { method: "Unequal weights", weight: 1, trials: 20 });
    expect(srs.tables).toEqual(equal.tables);
  });
  it("recovers truth in a full census, and convenience bias remains −8 at its census", () => {
    const census = run("sampling", { n: 1000, trials: 20 });
    expect(metric(census, "Sample mean")).toBeCloseTo(48, 10);
    expect(metric(census, "Theoretical SRS standard error")).toBe(0);
    const convenience = run("sampling", { method: "Convenience", n: 800, trials: 20 });
    expect(metric(convenience, "Sample mean")).toBeCloseTo(40, 10);
    expect(metric(convenience, "Expected convenience error")).toBeCloseTo(-8, 10);
    expect(metric(convenience, "Monte Carlo mean error (bias estimate)")).toBeCloseTo(
      -8,
      10,
    );
    expect(
      run("sampling", { method: "Convenience", n: 1000 }).metrics.find(
        (v) => v.label === "Sample mean",
      )!.value.available,
    ).toBe(false);
  });
  it("separates adjusted and pooled slopes under a known confounding model", () => {
    const r = run("confounding", { beta: 1, noiseY: 0 });
    expect(metric(r, "Z-adjusted slope")).toBeCloseTo(1, 12);
    expect(metric(r, "Unadjusted slope")).toBeGreaterThan(1.5);
    const z = run("confounding", { noiseX: 0 });
    expect(z.metrics.find((v) => v.label === "Z-adjusted slope")!.value.available).toBe(
      false,
    );
    const noConfound = run("confounding", { gamma: 0, beta: 1, noiseY: 0 });
    expect(metric(noConfound, "Unadjusted slope")).toBeCloseTo(1, 12);
  });
  it("computes potential outcomes from independent hand examples for all three causal models", () => {
    expect(causalOutcome("Common cause", 2, 3, 4, -10)).toBe(10);
    expect(causalOutcome("Common cause", 2, 3, 4, 10)).toBe(10);
    expect(causalOutcome("Reverse causation", 2, 3, 4, 10)).toBe(7);
    expect(causalOutcome("Direct effect", 2, 3, 4, 10)).toBe(24);
    for (const model of ["Common cause", "Reverse causation", "Direct effect"]) {
      const r = run("causation", { model, a: 2, dose: 1 });
      expect(metric(r, "Exact paired model effect (+dose minus −dose)")).toBeCloseTo(
        model === "Direct effect" ? 4 : 0,
        12,
      );
    }
    expect(
      run("causation", { dose: 0 }).metrics.find(
        (v) => v.label === "Realized randomized group difference",
      )!.value.available,
    ).toBe(false);
  });
  it("matches the hand-calculated extreme-point sensitivity reference without mutating base", () => {
    const base = [0, 1, 2].map((x) => ({ x, y: x, group: "Base", row: x + 1 })),
      before = structuredClone(base),
      s = sensitivityRows(base, { x: 3, y: 30, group: "Candidate", row: 4 }),
      after = s.rows[1]!;
    expect(after[2]).toBe(8.25);
    expect(after[3]).toBe(1.5);
    expect(after[4]).toBeCloseTo(Math.sqrt(632.75 / 3), 12);
    expect(after[6]).toBeCloseTo(9.1, 12);
    expect(after[7]).toBeCloseTo(-5.4, 12);
    expect(base).toEqual(before);
    expect(sensitivityRows(base, null).rows[0]!.slice(1)).toEqual(
      sensitivityRows(base, null).rows[1]!.slice(1),
    );
  });
  it("keeps source points and group summaries fixed across every misleading view", () => {
    const source = presentationPoints(5);
    for (const [i, g] of ["A", "B", "C"].entries())
      expect(
        value(mean(source.filter((v) => v.group === g).map((v) => v.y))),
      ).toBeCloseTo([96, 100, 104][i]!, 12);
    const full = run("misleading");
    for (const mode of [
      "Truncated bars",
      "Unequal scales",
      "Histogram bins",
      "Unordered line",
      "Selective observations",
    ]) {
      const r = run("misleading", { mode });
      expect(r.tables[0]).toEqual(full.tables[0]);
      expect(metric(r, "Full-data correlation")).toEqual(
        metric(full, "Full-data correlation"),
      );
    }
    expect(
      metric(
        run("misleading", { mode: "Selective observations", cut: 60 }),
        "Displayed subset n",
      ),
    ).toBe(0);
  });
  it("defines MCAR/MAR probabilities and calibrates MNAR without changing complete truth", () => {
    const pop = population(1, 40),
      ys = pop.map((v) => v.y),
      groups = pop.map((v) => v.group);
    expect(new Set(missingProbabilities(ys, groups, 0.4, 1, "MCAR"))).toEqual(
      new Set([0.4]),
    );
    const mar = missingProbabilities(ys, groups, 0.4, 1, "MAR");
    expect(mar[0]).toBeCloseTo(0.25, 12);
    expect(mar[999]).toBeCloseTo(1, 12);
    for (const mechanism of ["MCAR", "MAR", "MNAR"]) {
      const probs = missingProbabilities(ys, groups, 0.4, 1, mechanism);
      expect(value(mean(probs))).toBeCloseTo(0.4, 12);
      expect(probs.every((v) => v >= 0 && v <= 1)).toBe(true);
      expect(metric(run("missing", { mechanism }), "Complete-data mean")).toBeCloseTo(
        48,
        12,
      );
    }
    const mnar = missingProbabilities(ys, groups, 0.4, 1, "MNAR");
    const sorted = ys.map((y, i) => ({ y, p: mnar[i]! })).sort((a, b) => a.y - b.y);
    expect(sorted.every((v, i) => i === 0 || v.p >= sorted[i - 1]!.p)).toBe(true);
    expect(
      run("missing", { rate: 100 }).metrics.find(
        (v) => v.label === "Available-case mean",
      )!.value.available,
    ).toBe(false);
    expect(metric(run("missing", { rate: 0 }), "Available-case error")).toBe(0);
  });
  it("matches analytic family-wise probability and hand-enumerated Bonferroni decisions", () => {
    expect(familyProbability(20, 0.05)).toBeCloseTo(0.641514077591458, 14);
    expect(familyProbability(1, 0.05)).toBeCloseTo(0.05, 14);
    expect(familyProbability(20, 0.05, true)).toBe(0.05);
    expect(familyProbability(20, 0)).toBe(0);
    expect(familyProbability(20, 1)).toBe(1);
    expect(
      familyRates(
        [
          [0.001, 0.3],
          [0.04, 0.8],
          [0.8, 0.9],
        ],
        0.05,
      ),
    ).toEqual({ raw: 2 / 3, bonferroni: 1 / 3 });
  });
  it("matches null theory within Monte Carlo tolerance in both dependence models", () => {
    for (const dependence of ["Independent", "Perfectly shared"]) {
      const r = run("multiple", { dependence, trials: 2000 }),
        q = metric(r, "Theoretical family-wise error"),
        rate = metric(r, "Simulated family-wise error");
      expect(Math.abs(rate - q)).toBeLessThan(5 * Math.sqrt((q * (1 - q)) / 2000));
      const b = metric(r, "Theoretical Bonferroni family-wise error"),
        br = metric(r, "Simulated Bonferroni family-wise error");
      expect(Math.abs(br - b)).toBeLessThan(
        5 * Math.sqrt((b * (1 - b)) / 2000) + 1 / 2000,
      );
    }
  });
  it("keeps reporting choices separate from tested families and handles α endpoints", () => {
    const all = run("multiple"),
      only = run("multiple", { reporting: "Only minimum p" });
    expect(only.metrics).toEqual(all.metrics);
    expect(only.charts).toEqual(all.charts);
    expect(only.tables[0]!.rows).toHaveLength(1);
    expect(only.tables[0]!.rows[0]![1]).toBe(
      Math.min(...all.tables[0]!.rows.map((v) => v[1] as number)),
    );
    expect(metric(run("multiple", { alpha: 0 }), "Simulated family-wise error")).toBe(0);
    expect(metric(run("multiple", { alpha: 1 }), "Simulated family-wise error")).toBe(1);
  });
});
