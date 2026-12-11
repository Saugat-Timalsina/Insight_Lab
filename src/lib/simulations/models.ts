import { available, unavailable, summarize } from "@/lib/statistics/numeric";
import { pearson } from "@/lib/visualization/statistics";
import { domain } from "@/lib/visualization/svg";
import type { ExperimentConfig, ExperimentResult } from "@/types/experiments";
import type { ScatterPoint } from "@/types/visualization";
import {
  random,
  validate,
  value,
  cell,
  mean,
  ols,
  regressionRow,
  regressionHeaders,
  table,
  scatter,
  hist,
  bars,
  result,
  population,
  weightedSample,
} from "./core";
const num = (c: ExperimentConfig, k: string) => c.parameters[k] as number;
const text = (c: ExperimentConfig, k: string) => c.parameters[k] as string;
const pt = (x: number, y: number, group: string, row: number): ScatterPoint => ({
  x,
  y,
  group,
  row,
});
export function simpsonPoints(
  seed: number,
  nA: number,
  nB: number,
  d: number,
  b: number,
  noise: number,
) {
  const rng = random(seed, 2),
    p: ScatterPoint[] = [];
  for (const [group, n, sign] of [
    ["A", nA, -1],
    ["B", nB, 1],
  ] as const)
    for (let i = 0; i < n; i++) {
      const t = (2 * i) / (n - 1) - 1;
      p.push(
        pt(
          sign * d + t,
          -sign * d + b * t + noise * (2 * rng() - 1),
          group,
          p.length + 1,
        ),
      );
    }
  return p;
}
function simpson(c: ExperimentConfig) {
  const r = result(c),
    n = num(c, "n"),
    na = Math.round((n * num(c, "share")) / 100),
    p = simpsonPoints(
      c.seed,
      na,
      n - na,
      num(c, "separation"),
      num(c, "slope"),
      num(c, "noise"),
    ),
    a = p.filter((p) => p.group === "A"),
    b = p.filter((p) => p.group === "B");
  const rows = [
    regressionRow("A", a),
    regressionRow("B", b),
    regressionRow("Combined", p),
  ];
  r.tables = [table("Group and pooled regression", regressionHeaders, rows)];
  r.charts = [
    ...([
      ["Group A", a],
      ["Group B", b],
      ["Combined groups", p],
    ] as [string, ScatterPoint[]][]),
  ].map(([title, p]) => ({ model: scatter(title, p) }));
  for (const c of r.charts)
    if (c.model.plot?.kind === "scatter") c.model.plot.groups = ["A", "B"];
  const correlations = [a, b, p].map((v) =>
    pearson(
      v.map((p) => p.x),
      v.map((p) => p.y),
    ),
  );
  r.metrics = correlations.map((v, i) => ({
    label: ["Group A r", "Group B r", "Combined r"][i]!,
    value: v,
  }));
  const [ra, rb, rp] = correlations;
  const reversal =
    ra!.available &&
    rb!.available &&
    rp!.available &&
    ra!.value * rp!.value < 0 &&
    rb!.value * rp!.value < 0;
  r.observations = [
    `${na} observations in A and ${n - na} in B; all ${n} enter the combined result.`,
    reversal
      ? "The measured pooled correlation reverses the sign of both within-group correlations."
      : "These settings do not produce a strict sign reversal of both within-group correlations. Compare the measured values.",
  ];
  r.equations = [
    "A: X = −d + t; Y = d + βt + E",
    "B: X = d + t; Y = −d + βt + E",
    "t evenly spaced in [−1,1]; E ~ Uniform(−noise, +noise)",
  ];
  return r;
}
function sampling(c: ExperimentConfig) {
  const r = result(c),
    pop = population(c.seed, num(c, "gap")),
    truth = value(mean(pop.map((v) => v.y))),
    method = text(c, "method"),
    w = method === "Convenience" ? 0 : method === "Simple random" ? 1 : num(c, "weight"),
    n = num(c, "n"),
    trials = num(c, "trials"),
    eligible = w === 0 ? 800 : 1000;
  r.metrics = [
    { label: "Population mean", value: available(truth) },
    { label: "Eligible population", value: available(eligible) },
  ];
  r.equations = [
    "Population mean = 0.8 × 40 + 0.2 × (40 + gap)",
    "Selection key = −log(U) / relative weight; take n smallest finite keys",
    "SRS standard error = √[(1 − n/N) × S² / n], using population sample variance S²",
  ];
  if (n > eligible) {
    const u = unavailable<number>(
      `Requested ${n}, but only ${eligible} units have positive selection weight.`,
    );
    r.metrics.push({ label: "Sample mean", value: u });
    r.observations = [u.available ? "" : u.reason];
    r.tables = [
      table(
        "Population composition",
        ["Group", "Population n", "Population mean"],
        [
          ["A", 800, 40],
          ["B", 200, 40 + num(c, "gap")],
        ],
      ),
    ];
    return r;
  }
  const estimates: number[] = [],
    first = weightedSample(pop, n, w, random(c.seed, 10));
  for (let t = 0; t < trials; t++)
    estimates.push(
      value(mean(weightedSample(pop, n, w, random(c.seed, 10 + t)).map((v) => v.y))),
    );
  const sampleMean = value(mean(first.map((v) => v.y))),
    errors = estimates.map((v) => v - truth),
    stats = summarize(estimates),
    rmse = Math.sqrt(errors.reduce((s, v) => s + v * v, 0) / trials);
  r.metrics.push(
    { label: "Sample mean", value: available(sampleMean) },
    { label: "This sample error", value: available(sampleMean - truth) },
    { label: "Monte Carlo mean error (bias estimate)", value: mean(errors) },
    { label: "Repeated-estimate sample SD", value: stats.sd },
    { label: "Monte Carlo RMSE", value: available(rmse) },
  );
  if (method === "Simple random")
    r.metrics.push({
      label: "Theoretical SRS standard error",
      value: available(
        Math.sqrt(((1 - n / 1000) * value(summarize(pop.map((v) => v.y)).variance)) / n),
      ),
    });
  if (method === "Convenience")
    r.metrics.push({ label: "Expected convenience error", value: available(40 - truth) });
  const composition = ["A", "B"].map((g) => {
    const s = first.filter((v) => v.group === g),
      p = pop.filter((v) => v.group === g);
    return [
      g,
      p.length,
      cell(mean(p.map((v) => v.y))),
      s.length,
      cell(mean(s.map((v) => v.y))),
    ];
  });
  r.tables = [
    table(
      "Population and selected sample",
      ["Group", "Population n", "Population mean", "Sample n", "Sample mean"],
      composition,
    ),
    table(
      "Repeated estimates",
      ["Repetition", "Estimate", "Error"],
      estimates.map((v, i) => [i + 1, v, v - truth]),
    ),
  ];
  r.charts = [
    { model: hist("Repeated sample means", estimates, 20, "Sample mean") },
    {
      model: bars(
        "Selected sample composition",
        ["A", "B"].map((g) => ({
          category: g,
          value: first.filter((v) => v.group === g).length,
          n: first.filter((v) => v.group === g).length,
        })),
        "Selected count",
      ),
    },
  ];
  r.observations = [
    `${n} selected without replacement from ${eligible} eligible units. ${trials} repeated samples use the same fixed population.`,
    method === "Convenience"
      ? "B has zero selection probability. Increasing n within A cannot represent B."
      : method === "Unequal weights"
        ? "This is an unweighted estimator from weighted selection. Weight 1 matches SRS; a full eligible census recovers truth."
        : "The SRS mean is design-unbiased. A particular sample can still miss the population mean.",
    "The repeated-estimate SD describes variability; average error estimates systematic bias with Monte Carlo uncertainty.",
  ];
  return r;
}
function confounding(c: ExperimentConfig) {
  const r = result(c),
    n = num(c, "n"),
    n1 = Math.round((n * num(c, "share")) / 100),
    ux = random(c.seed, 2),
    ey = random(c.seed, 3),
    p: ScatterPoint[] = [];
  for (let i = 0; i < n; i++) {
    const z = i < n1 ? 1 : 0,
      x = num(c, "delta") * z + num(c, "noiseX") * (2 * ux() - 1),
      y = num(c, "beta") * x + num(c, "gamma") * z + num(c, "noiseY") * (2 * ey() - 1);
    p.push(pt(x, y, `Z = ${z}`, i + 1));
  }
  const strata = ["Z = 0", "Z = 1"].map((g) => p.filter((v) => v.group === g)),
    residual: ScatterPoint[] = [];
  for (const s of strata) {
    const mx = value(mean(s.map((v) => v.x))),
      my = value(mean(s.map((v) => v.y)));
    s.forEach((v) => residual.push(pt(v.x - mx, v.y - my, v.group, v.row)));
  }
  const adjusted = ols(
    residual.map((v) => v.x),
    residual.map((v) => v.y),
  );
  r.metrics = [
    { label: "True X effect (β)", value: available(num(c, "beta")) },
    {
      label: "Unadjusted slope",
      value: ols(
        p.map((v) => v.x),
        p.map((v) => v.y),
      ).slope,
    },
    { label: "Z-adjusted slope", value: adjusted.slope },
  ];
  r.tables = [
    table("Unadjusted and stratified regressions", regressionHeaders, [
      regressionRow("Pooled", p),
      ...strata.map((s, i) => regressionRow(`Z = ${i}`, s)),
      regressionRow("Within-Z centered", residual),
    ]),
  ];
  r.charts = [
    { model: scatter("Observed relationship, colored by Z", p) },
    {
      model: scatter(
        "Within-Z centered relationship",
        residual,
        "X minus group mean",
        "Y minus group mean",
      ),
    },
  ];
  r.diagram = {
    nodes: ["Z", "X", "Y"],
    edges: [
      ["Z", "X"],
      ["Z", "Y"],
      ["X", "Y"],
    ],
    caption: "Assumed model: Z → X, Z → Y, X → Y. Edge coefficients can be zero.",
  };
  r.equations = [
    "X = δZ + U; Y = βX + γZ + E",
    "Adjusted slope = Σ[(X − X̄Z)(Y − ȲZ)] / Σ[(X − X̄Z)²]",
  ];
  r.observations = [
    `Z = 1: ${n1}; Z = 0: ${n - n1}. Adjustment uses all ${n} observations.`,
    num(c, "noiseX") === 0
      ? "X has no within-Z variation: the adjusted slope is unavailable because X and Z are collinear."
      : "The adjusted slope uses within-group variation. Sampling noise may keep it away from β.",
    "The causal arrows are model assumptions, not conclusions drawn from these correlations.",
  ];
  return r;
}
export function causalOutcome(
  model: string,
  a: number,
  z: number,
  uy: number,
  x: number,
) {
  return model === "Direct effect"
    ? a * x + uy
    : model === "Reverse causation"
      ? z + uy
      : a * z + uy;
}
function causation(c: ExperimentConfig) {
  const r = result(c),
    n = num(c, "n"),
    a = num(c, "a"),
    noise = num(c, "noise"),
    dose = num(c, "dose"),
    model = text(c, "model"),
    rz = random(c.seed, 2),
    rx = random(c.seed, 3),
    ry = random(c.seed, 4),
    ra = random(c.seed, 5);
  const assignments: number[] = Array.from({ length: n }, (_, i) => (i < n / 2 ? -1 : 1));
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(ra() * (i + 1));
    [assignments[i], assignments[j]] = [assignments[j]!, assignments[i]!];
  }
  const obs: ScatterPoint[] = [],
    intervened: ScatterPoint[] = [],
    effects: number[] = [];
  for (let i = 0; i < n; i++) {
    const z = 2 * rz() - 1,
      ux = noise * (2 * rx() - 1),
      uy = noise * (2 * ry() - 1),
      y0 = z + uy,
      x =
        model === "Common cause"
          ? a * z + ux
          : model === "Reverse causation"
            ? a * y0 + ux
            : z + ux,
      y = causalOutcome(model, a, z, uy, x),
      setX = assignments[i]! * dose;
    obs.push(pt(x, y, "Observed", i + 1));
    intervened.push(
      pt(
        setX,
        causalOutcome(model, a, z, uy, setX),
        assignments[i] === 1 ? "Assigned +dose" : "Assigned −dose",
        i + 1,
      ),
    );
    effects.push(
      causalOutcome(model, a, z, uy, dose) - causalOutcome(model, a, z, uy, -dose),
    );
  }
  const plus = intervened.filter((v) => v.group === "Assigned +dose"),
    minus = intervened.filter((v) => v.group === "Assigned −dose");
  r.metrics = [
    {
      label: "Observational r",
      value: pearson(
        obs.map((v) => v.x),
        obs.map((v) => v.y),
      ),
    },
    {
      label: "Randomized r",
      value: pearson(
        intervened.map((v) => v.x),
        intervened.map((v) => v.y),
      ),
    },
    { label: "Exact paired model effect (+dose minus −dose)", value: mean(effects) },
    {
      label: "Realized randomized group difference",
      value:
        dose === 0
          ? unavailable(
              "Dose zero gives identical X values, not two distinct interventions.",
            )
          : available(
              value(mean(plus.map((v) => v.y))) - value(mean(minus.map((v) => v.y))),
            ),
    },
  ];
  r.charts = [
    { model: scatter("Observational study", obs) },
    {
      model: scatter(
        "Modeled randomized intervention",
        intervened,
        "Assigned X",
        "Y under intervention",
      ),
    },
  ];
  r.tables = [
    table(
      "Randomized assignment groups",
      ["Group", "n", "Assigned X", "Mean Y"],
      [
        ...([
          ["−dose", minus],
          ["+dose", plus],
        ] as [string, ScatterPoint[]][]),
      ].map(([name, p]) => [name, p.length, p[0]!.x, cell(mean(p.map((v) => v.y)))]),
    ),
  ];
  const edges: [string, string][] =
    model === "Common cause"
      ? [
          ["Z", "X"],
          ["Z", "Y"],
        ]
      : model === "Reverse causation"
        ? [
            ["Z", "Y"],
            ["Y", "X"],
          ]
        : [
            ["Z", "X"],
            ["X", "Y"],
          ];
  r.diagram = {
    nodes: ["Z", "X", "Y"],
    edges,
    caption: `Observational model: ${edges.map((e) => e.join(" → ")).join(", ")}. Intervention removes every arrow into X; ${model === "Direct effect" ? "X → Y remains." : "no X → Y path remains."}`,
  };
  r.equations = [
    model === "Common cause"
      ? "X = aZ + Ux; Y = aZ + Uy"
      : model === "Reverse causation"
        ? "Y = Z + Uy; X = aY + Ux"
        : "X = Z + Ux; Y = aX + Uy",
    "do(X = ±dose): replace the X equation; retain the Y equation and each unit’s exogenous terms",
  ];
  r.observations = [
    `Balanced assignment: ${n / 2} units per group. The exact paired effect averages both potential outcomes for all ${n} units.`,
    model === "Direct effect"
      ? `The direct model implies a paired effect of ${2 * dose * a}. A realized group contrast can differ because of random imbalance.`
      : "There is no modeled X → Y effect. A finite randomized group contrast can still be nonzero.",
    "These equations supply causal knowledge that the observational scatterplot does not provide.",
  ];
  return r;
}
export function sensitivityRows(base: ScatterPoint[], candidate: ScatterPoint | null) {
  const after = candidate ? [...base, candidate] : [...base];
  const row = (label: string, p: ScatterPoint[]) => {
    const y = p.map((v) => v.y),
      x = p.map((v) => v.x),
      s = summarize(y),
      fit = ols(x, y);
    return [
      label,
      p.length,
      cell(s.mean),
      cell(s.median),
      cell(s.sd),
      cell(pearson(x, y)),
      cell(fit.slope),
      cell(fit.intercept),
      cell(fit.r2),
    ];
  };
  return { after, rows: [row("Base", base), row("After candidate choice", after)] };
}
function outlier(c: ExperimentConfig) {
  const r = result(c),
    rng = random(c.seed, 2),
    n = num(c, "n"),
    base = Array.from({ length: n }, (_, i) => {
      const x = -2 + (4 * i) / (n - 1);
      return pt(
        x,
        num(c, "slope") * x + num(c, "noise") * (2 * rng() - 1),
        "Base",
        i + 1,
      );
    }),
    candidate = pt(num(c, "x"), num(c, "y"), "Candidate", n + 1),
    s = sensitivityRows(base, text(c, "included") === "Included" ? candidate : null),
    all = [...base, candidate],
    domains = { x: domain(all.map((v) => v.x)), y: domain(all.map((v) => v.y)) };
  r.tables = [
    table(
      "Sensitivity comparison",
      [
        "View",
        "n",
        "Mean Y",
        "Median Y",
        "Sample SD Y",
        "Pearson r",
        "OLS slope",
        "OLS intercept",
        "R²",
      ],
      s.rows,
    ),
  ];
  r.charts = [
    { model: scatter("Base observations", base, "X", "Y", domains) },
    { model: scatter("After candidate choice", s.after, "X", "Y", domains) },
  ];
  r.metrics = [
    { label: "Base mean Y", value: mean(base.map((v) => v.y)) },
    { label: "After mean Y", value: mean(s.after.map((v) => v.y)) },
    {
      label: "Base slope",
      value: ols(
        base.map((v) => v.x),
        base.map((v) => v.y),
      ).slope,
    },
    {
      label: "After slope",
      value: ols(
        s.after.map((v) => v.x),
        s.after.map((v) => v.y),
      ).slope,
    },
  ];
  r.equations = [
    "Base: X evenly spaced in [−2,2]; Y = slope × X + Uniform(−noise,+noise)",
    "Sample SD uses denominator n−1; OLS includes an intercept.",
  ];
  r.observations = [
    `${n} base observations; candidate ${text(c, "included").toLowerCase()}. Axes include the candidate location in both panels for a consistent comparison.`,
    "The candidate is synthetic, not automatically an error. Inspect the median, SD, correlation and regression alongside the mean.",
  ];
  return r;
}
export function presentationPoints(seed: number) {
  const rx = random(seed, 2),
    ry = random(seed, 3),
    p: ScatterPoint[] = [];
  [45, 50, 55].forEach((center, g) => {
    const x = Array.from({ length: 20 }, () => 8 * rx() - 4),
      e = Array.from({ length: 20 }, () => 12 * ry() - 6),
      mx = value(mean(x)),
      me = value(mean(e));
    x.forEach((v, i) => {
      const xx = center + v - mx;
      p.push(pt(xx, 60 + 0.8 * xx + e[i]! - me, ["A", "B", "C"][g]!, p.length + 1));
    });
  });
  return p;
}
function misleading(c: ExperimentConfig) {
  const r = result(c),
    p = presentationPoints(c.seed),
    mode = text(c, "mode"),
    items = ["A", "B", "C"].map((g) => ({
      category: g,
      value: value(mean(p.filter((v) => v.group === g).map((v) => v.y))),
      n: 20,
    }));
  const axes = { x: [30, 70] as [number, number], y: [80, 120] as [number, number] };
  r.tables = [
    table("Full source relationship", regressionHeaders, [
      regressionRow("All source observations", p),
    ]),
  ];
  r.metrics = [
    { label: "Source observations", value: available(p.length) },
    {
      label: "Full-data correlation",
      value: pearson(
        p.map((v) => v.x),
        p.map((v) => v.y),
      ),
    },
  ];
  if (mode === "Truncated bars" || mode === "Unordered line") {
    r.charts = [
      { model: bars("Reference: zero-baseline bars", items, "Mean Y") },
      {
        model: bars(
          mode === "Truncated bars"
            ? "Deliberate distortion: truncated bars"
            : "Deliberate mismatch: connected nominal groups",
          text(c, "order") === "Value descending" && mode === "Unordered line"
            ? [...items].reverse()
            : items,
          "Mean Y",
        ),
        distortion: {
          kind: mode === "Truncated bars" ? "truncated" : "nominal",
          baseline: num(c, "baseline"),
        },
      },
    ];
  } else if (mode === "Histogram bins")
    r.charts = [
      {
        model: hist(
          "Reference: 6 equal-width bins",
          p.map((v) => v.y),
          6,
          "Y",
        ),
      },
      {
        model: hist(
          `Alternative: ${num(c, "bins")} equal-width bins`,
          p.map((v) => v.y),
          num(c, "bins"),
          "Y",
        ),
      },
    ];
  else if (mode === "Unequal scales")
    r.charts = [
      { model: scatter("Reference: fixed axis spans", p, "X", "Y", axes) },
      {
        model: scatter("Alternative: selected Y span", p, "X", "Y", {
          x: axes.x,
          y: [100 - num(c, "span") / 2, 100 + num(c, "span") / 2],
        }),
      },
    ];
  else {
    const selected = p.filter((v) => v.x >= num(c, "cut")),
      m = scatter(`Selected: X ≥ ${num(c, "cut")}`, selected, "X", "Y", axes);
    if (m.plot?.kind === "scatter") m.plot.groups = ["A", "B", "C"];
    m.counts.total = p.length;
    m.counts.filtered = p.length - selected.length;
    r.charts = [
      { model: scatter("Reference: all observations", p, "X", "Y", axes) },
      { model: m },
    ];
    r.tables.push(
      table("Selected subset relationship", regressionHeaders, [
        regressionRow("Selected observations", selected),
      ]),
    );
    r.metrics.push({ label: "Displayed subset n", value: available(selected.length) });
  }
  r.equations = [
    "Group X means = 45, 50, 55; group Y means = 96, 100, 104",
    "Y = 60 + 0.8X + group-centered uniform residual",
  ];
  r.observations = [
    "The 60 source observations remain identical across every presentation choice for this seed.",
    mode === "Selective observations"
      ? "The selection rule changes the displayed subset and its statistics. It does not change the source; the full result remains visible."
      : "Only the presentation changes. Full-data r, slope and group summaries remain identical.",
    mode === "Truncated bars"
      ? `The alternative bars begin at ${num(c, "baseline")}; compare the exact group means before judging their lengths.`
      : mode === "Unordered line"
        ? "A, B and C are nominal labels. Connecting them suggests an order that is absent from this model."
        : mode === "Unequal scales"
          ? "Changing the Y span changes apparent steepness. The numeric slope and r are unchanged."
          : "Compare the settings and the numerical alternatives before interpreting the picture.",
  ];
  return r;
}
export function missingProbabilities(
  y: number[],
  groups: string[],
  rate: number,
  strength: number,
  mechanism: string,
) {
  if (rate === 0 || rate === 1) return y.map(() => rate);
  if (mechanism === "MCAR") return y.map(() => rate);
  if (mechanism === "MAR") {
    const delta = strength * Math.min(rate / 0.2, (1 - rate) / 0.8);
    return groups.map((g) =>
      Math.max(0, Math.min(1, rate + (g === "A" ? -0.2 : 0.8) * delta)),
    );
  }
  const s = summarize(y),
    center = value(s.mean),
    sd = value(s.sd),
    z = y.map((v) => (sd === 0 ? 0 : (v - center) / sd)),
    logistic = (v: number) => 1 / (1 + Math.exp(-v));
  let lo = -80,
    hi = 80;
  for (let k = 0; k < 70; k++) {
    const b = (lo + hi) / 2,
      average = z.reduce((s, v) => s + logistic(b + 6 * strength * v), 0) / z.length;
    if (average > rate) hi = b;
    else lo = b;
  }
  return z.map((v) => logistic((lo + hi) / 2 + 6 * strength * v));
}
function missing(c: ExperimentConfig) {
  const r = result(c),
    pop = population(c.seed, num(c, "gap")),
    y = pop.map((v) => v.y),
    probs = missingProbabilities(
      y,
      pop.map((v) => v.group),
      num(c, "rate") / 100,
      num(c, "strength"),
      text(c, "mechanism"),
    ),
    rng = random(c.seed, 2),
    masked = pop.map((v, i) => ({ ...v, p: probs[i]!, missing: rng() < probs[i]! })),
    retained = masked.filter((v) => !v.missing),
    truth = value(mean(y)),
    estimate = mean(retained.map((v) => v.y));
  r.metrics = [
    { label: "Complete-data mean", value: available(truth) },
    { label: "Available-case mean", value: estimate },
    {
      label: "Available-case error",
      value: estimate.available ? available(estimate.value - truth) : estimate,
    },
    { label: "Expected missing fraction", value: mean(probs) },
    {
      label: "Realized missing fraction",
      value: available(1 - retained.length / pop.length),
    },
    { label: "Retained n", value: available(retained.length) },
  ];
  r.tables = [
    table(
      "Missingness by observed group",
      [
        "Group",
        "Complete n",
        "Expected missing fraction",
        "Missing n",
        "Retained n",
        "Complete mean",
        "Available mean",
      ],
      ["A", "B"].map((g) => {
        const all = masked.filter((v) => v.group === g),
          keep = all.filter((v) => !v.missing);
        return [
          g,
          all.length,
          cell(mean(all.map((v) => v.p))),
          all.length - keep.length,
          keep.length,
          cell(mean(all.map((v) => v.y))),
          cell(mean(keep.map((v) => v.y))),
        ];
      }),
    ),
    table(
      "Masked synthetic records",
      ["Unit", "Observed group Z", "Available Y", "Missingness probability"],
      masked.map((v) => [v.id, v.group, v.missing ? null : v.y, v.p]),
    ),
  ];
  r.charts = [
    { model: hist("Known complete Y distribution", y, 20, "Y") },
    {
      model: hist(
        "Available Y distribution",
        retained.map((v) => v.y),
        20,
        "Available Y",
      ),
    },
  ];
  r.charts[1]!.model.counts.total = 1000;
  r.charts[1]!.model.counts.missing = 1000 - retained.length;
  r.equations = [
    text(c, "mechanism") === "MCAR"
      ? "P(Y missing | Z,Y) = r"
      : text(c, "mechanism") === "MAR"
        ? "pA = r − 0.2δ; pB = r + 0.8δ; δ = strength × min(r/0.2,(1−r)/0.8)"
        : "P(Y missing | Z,Y) = logistic(b + 6 × strength × standardized Y); mean probability calibrated to r",
    "Mask Y if independent U < its missingness probability; Z is always observed.",
  ];
  r.observations = [
    `${1000 - retained.length} of 1,000 Y values are missing in this draw; ${retained.length} remain available.`,
    "The complete mean is known only because we generated every value. A real analysis would not have that truth available.",
    "Equal expected missing fractions do not guarantee equal realized estimates. The mechanism is a model input, not an inference from observed data.",
  ];
  return r;
}
export function familyProbability(m: number, alpha: number, shared = false) {
  return shared ? alpha : alpha === 1 ? 1 : -Math.expm1(m * Math.log1p(-alpha));
}
export function familyRates(families: number[][], alpha: number) {
  return {
    raw: families.filter((p) => p.some((v) => v < alpha)).length / families.length,
    bonferroni:
      families.filter((p) => p.some((v) => v < alpha / p.length)).length /
      families.length,
  };
}
function multiple(c: ExperimentConfig) {
  const r = result(c),
    m = num(c, "tests"),
    alpha = num(c, "alpha"),
    trials = num(c, "trials"),
    shared = text(c, "dependence") === "Perfectly shared",
    mins: number[] = [],
    first: number[] = [];
  let raw = 0,
    bonf = 0;
  for (let t = 0; t < trials; t++) {
    const rng = random(c.seed, 10 + t),
      p0 = rng();
    let min = p0;
    for (let j = 0; j < m; j++) {
      const p = j === 0 || shared ? p0 : rng();
      min = Math.min(min, p);
      if (t === 0) first.push(p);
    }
    mins.push(min);
    if (min < alpha) raw++;
    if (min < alpha / m) bonf++;
  }
  const theory = familyProbability(m, alpha, shared),
    adjTheory = familyProbability(m, alpha / m, shared);
  r.metrics = [
    { label: "Theoretical family-wise error", value: available(theory) },
    { label: "Simulated family-wise error", value: available(raw / trials) },
    { label: "Theoretical Bonferroni family-wise error", value: available(adjTheory) },
    { label: "Simulated Bonferroni family-wise error", value: available(bonf / trials) },
    {
      label: "Theoretical Monte Carlo SE (unadjusted)",
      value: available(Math.sqrt((theory * (1 - theory)) / trials)),
    },
    { label: "Bonferroni per-test threshold", value: available(alpha / m) },
  ];
  const onlyMin = text(c, "reporting") === "Only minimum p",
    min = Math.min(...first),
    display = onlyMin
      ? first.map((v, i) => ({ v, i })).filter((v) => v.i === first.indexOf(min))
      : first.map((v, i) => ({ v, i }));
  r.tables = [
    table(
      "First generated family: reporting view",
      ["Attempted test", "Null p-value", "Bonferroni-adjusted p", "p < α?", "p < α/m?"],
      display.map(({ v, i }) => [
        i + 1,
        v,
        Math.min(1, m * v),
        v < alpha ? "Yes" : "No",
        v < alpha / m ? "Yes" : "No",
      ]),
    ),
    table(
      "Repeated family counts",
      ["Rule", "False-positive families", "Families", "Fraction", "Theory"],
      [
        ["Unadjusted", raw, trials, raw / trials, theory],
        ["Bonferroni", bonf, trials, bonf / trials, adjTheory],
      ],
    ),
  ];
  r.charts = [
    {
      model: hist(
        "Minimum p-value across repeated families",
        mins,
        20,
        "Family minimum p",
      ),
    },
    {
      model: bars(
        "Family-wise error comparison",
        [
          { category: "Raw theory", value: theory, n: trials },
          { category: "Raw simulated", value: raw / trials, n: trials },
          { category: "Bonf. theory", value: adjTheory, n: trials },
          { category: "Bonf. simulated", value: bonf / trials, n: trials },
        ],
        "Probability",
      ),
    },
  ];
  // The four comparison bars reuse the same families, rather than four disjoint samples.
  r.charts[1]!.model.counts.total = trials;
  r.charts[1]!.model.counts.eligible = trials;
  r.equations = [
    "All nulls true; calibrated continuous-null p ~ Uniform(0,1)",
    shared
      ? "Perfectly shared p-values: FWER = α; Bonferroni FWER = α/m"
      : "Independent tests: FWER = 1 − (1−α)^m; Bonferroni FWER = 1 − (1−α/m)^m",
    "Theoretical Monte Carlo SE = √[q(1−q)/families]; reject with strict p < threshold",
  ];
  r.observations = [
    `${m} tests attempted per family; ${onlyMin ? 1 : m} reported from the first family. ${trials} independent repeated families estimate the family-wise error.`,
    shared
      ? "All tests in a family share one p-value. The independent-tests formula is not used for these results."
      : "The independent-tests formula assumes independence within each family.",
    `The first family’s minimum p is ${min.toPrecision(5)}; it was not chosen by searching for significance.`,
    "Every rejection here is a false positive because all nulls are true by construction. A p-value is not a posterior hypothesis probability.",
  ];
  return r;
}
export function runExperiment(config: ExperimentConfig): ExperimentResult {
  validate(config);
  const models = {
    simpson,
    sampling,
    confounding,
    causation,
    outlier,
    misleading,
    missing,
    multiple,
  };
  return models[config.id](config);
}
