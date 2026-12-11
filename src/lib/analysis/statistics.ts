import { available, unavailable, summarize } from "@/lib/statistics/numeric";
import { pearson } from "@/lib/visualization/statistics";
import { random } from "@/lib/simulations/core";
import {
  studentSurvival,
  studentCritical,
  normalCritical,
  fSurvival,
  chiSurvival,
} from "./distributions";
import type { Available } from "@/types/dataset";
export const numeric = (x: number): Available<number> =>
  Number.isFinite(x)
    ? available(x)
    : unavailable("The result exceeds finite numeric precision; review units.");
export function val(a: Available<number>) {
  if (!a.available) throw new Error(a.reason);
  return a.value;
}
export function sum(a: readonly number[]) {
  let s = 0,
    c = 0;
  for (const x of a) {
    const y = x - c,
      t = s + y;
    c = t - s - y;
    s = t;
  }
  return s;
}
export function supported(values: readonly number[]) {
  if (
    values.some(
      (v) =>
        !Number.isFinite(v) || Math.abs(v) > 1e100 || (v !== 0 && Math.abs(v) < 1e-100),
    )
  )
    throw new Error(
      "Inferential calculations support magnitudes from 1e-100 to 1e100 (and zero). Rescale measurements with meaningful units.",
    );
}
export function sample(a: readonly number[]) {
  supported(a);
  const s = summarize(a),
    m = val(s.mean),
    origin = a[0]!,
    d = a.map((v) => v - origin),
    shift = sum(d) / a.length,
    centered = d.map((v) => v - shift),
    ss = sum(centered.map((v) => v * v));
  return {
    n: a.length,
    mean: m,
    ss,
    sd: a.length > 1 ? Math.sqrt(ss / (a.length - 1)) : NaN,
    centered,
  };
}
export function meanInterval(
  a: readonly number[],
  confidence: number,
): Available<{ lower: number; upper: number }> {
  if (a.length < 2)
    return unavailable("A mean interval needs at least two observations.");
  const s = sample(a);
  if (!(s.sd > 0))
    return unavailable(
      "Zero observed variation does not support a model-based uncertainty interval.",
    );
  return interval(s.mean, (studentCritical(confidence, s.n - 1) * s.sd) / Math.sqrt(s.n));
}
export function interval(
  center: number,
  half: number,
): Available<{ lower: number; upper: number }> {
  const lower = center - half,
    upper = center + half;
  return [lower, upper].every(Number.isFinite)
    ? available({ lower, upper })
    : unavailable("Interval bounds exceed finite precision.");
}
export function ranks(a: readonly number[]) {
  const indices = a.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v),
    rank = new Array<number>(a.length);
  let ties = 0;
  for (let start = 0; start < a.length;) {
    let end = start + 1;
    while (end < a.length && indices[end]!.v === indices[start]!.v) end++;
    const average = (start + 1 + end) / 2;
    for (let j = start; j < end; j++) rank[indices[j]!.i] = average;
    if (end - start > 1) ties += end - start;
    start = end;
  }
  return { rank, ties };
}
export function correlation(
  x: readonly number[],
  y: readonly number[],
  confidence: number,
) {
  const r = pearson(x, y);
  const no = unavailable<number>(
    "Correlation inference needs at least three variable pairs.",
  );
  if (!r.available)
    return {
      r,
      t: no,
      p: no,
      ci: unavailable<{ lower: number; upper: number }>(r.reason),
    };
  if (Math.abs(r.value) >= 1 - 1e-14)
    return {
      r,
      t: unavailable<number>(
        "Perfect or numerically indistinguishable correlation gives a degenerate t statistic.",
      ),
      p: unavailable<number>(
        "Parametric inference is withheld for a degenerate perfect-fit sample.",
      ),
      ci: unavailable<{ lower: number; upper: number }>(
        "Fisher-z intervals are not supported at perfect correlation.",
      ),
    };
  const t = r.value * Math.sqrt((x.length - 2) / ((1 - r.value) * (1 + r.value))),
    p = 2 * studentSurvival(Math.abs(t), x.length - 2);
  const width =
      x.length >= 4 ? normalCritical(confidence) / Math.sqrt(x.length - 3) : null,
    z = Math.atanh(r.value);
  return {
    r,
    t: numeric(t),
    p: numeric(p),
    ci:
      width === null
        ? unavailable<{ lower: number; upper: number }>(
            "Fisher-z needs at least four pairs.",
          )
        : available({ lower: Math.tanh(z - width), upper: Math.tanh(z + width) }),
  };
}
export function spearman(x: readonly number[], y: readonly number[], seed: number) {
  const rx = ranks(x),
    ry = ranks(y),
    rho = pearson(rx.rank, ry.rank),
    none = unavailable<number>(
      "Rank correlation needs at least three pairs with variation in both ranks.",
    );
  if (!rho.available)
    return {
      rho,
      p: none,
      tiesX: rx.ties,
      tiesY: ry.ties,
      permutations: 0,
      procedure: "Unavailable",
    };
  if (x.length > 500) {
    const c = correlation(rx.rank, ry.rank, 0.95);
    return {
      rho,
      p: c.p,
      tiesX: rx.ties,
      tiesY: ry.ties,
      permutations: 0,
      procedure:
        "Large-sample Student-t approximation (>500 pairs); no rank-correlation CI",
    };
  }
  const a = sample(rx.rank),
    b = sample(ry.rank),
    denom = Math.sqrt(a.ss * b.ss),
    observed = Math.abs(rho.value),
    permuted = [...b.centered];
  let exceed = 0,
    total = 0;
  const count = () => {
    total++;
    const statistic = Math.abs(sum(a.centered.map((v, i) => v * permuted[i]!)) / denom);
    if (statistic >= observed - 1e-12) exceed++;
  };
  if (x.length <= 8) {
    function enumerate(k: number) {
      if (k === permuted.length) {
        count();
        return;
      }
      for (let j = k; j < permuted.length; j++) {
        [permuted[k], permuted[j]] = [permuted[j]!, permuted[k]!];
        enumerate(k + 1);
        [permuted[k], permuted[j]] = [permuted[j]!, permuted[k]!];
      }
    }
    enumerate(0);
    return {
      rho,
      p: available(exceed / total),
      tiesX: rx.ties,
      tiesY: ry.ties,
      permutations: total,
      procedure:
        "Exact absolute-rho permutation test over labeled pairings (ties retained)",
    };
  }
  const rng = random(seed, 75);
  for (let rep = 0; rep < 4999; rep++) {
    for (let j = permuted.length - 1; j > 0; j--) {
      const k = Math.floor(rng() * (j + 1));
      [permuted[j], permuted[k]] = [permuted[k]!, permuted[j]!];
    }
    count();
  }
  return {
    rho,
    p: available((exceed + 1) / (total + 1)),
    tiesX: rx.ties,
    tiesY: ry.ties,
    permutations: total,
    procedure:
      "Seeded absolute-rho permutation test: 4,999 draws, plus-one p=(b+1)/(B+1)",
  };
}
export function welch(a: readonly number[], b: readonly number[], confidence: number) {
  if (a.length < 2 || b.length < 2)
    throw new Error("Welch’s test requires at least two measurements in each group.");
  const x = sample(a),
    y = sample(b),
    difference =
      sum(a.map((v) => v - a[0]!)) / a.length - sum(b.map((v) => v - a[0]!)) / b.length,
    v1 = x.sd / Math.sqrt(x.n),
    v2 = y.sd / Math.sqrt(y.n),
    se = Math.hypot(v1, v2);
  if (!(se > 0))
    throw new Error(
      "Both groups have zero observed variance; Welch inference is undefined.",
    );
  const w1 = (v1 / se) ** 2,
    w2 = (v2 / se) ** 2,
    df = 1 / ((w1 * w1) / (x.n - 1) + (w2 * w2) / (y.n - 1)),
    t = difference / se;
  return {
    difference,
    se,
    df,
    t,
    p: 2 * studentSurvival(Math.abs(t), df),
    ci: interval(difference, studentCritical(confidence, df) * se),
  };
}
export function paired(a: readonly number[], b: readonly number[], confidence: number) {
  if (a.length !== b.length || a.length < 2)
    throw new Error("Paired inference requires at least two validated complete pairs.");
  const differences = a.map((v, i) => v - b[i]!),
    s = sample(differences);
  if (!(s.sd > 0))
    throw new Error(
      "All paired differences are identical; the standard-error model is degenerate.",
    );
  const se = s.sd / Math.sqrt(s.n),
    t = s.mean / se,
    df = s.n - 1;
  return {
    difference: s.mean,
    se,
    df,
    t,
    p: 2 * studentSurvival(Math.abs(t), df),
    dz: s.mean / s.sd,
    ci: interval(s.mean, studentCritical(confidence, df) * se),
    differences,
  };
}
export function regression(
  x: readonly number[],
  y: readonly number[],
  confidence: number,
) {
  if (x.length !== y.length || x.length < 3)
    throw new Error("Regression needs at least three complete pairs.");
  const a = sample(x),
    b = sample(y),
    span = Math.max(...x) - Math.min(...x),
    scale = Math.max(...x.map(Math.abs));
  if (!(a.ss > 0) || span <= 64 * Number.EPSILON * scale)
    throw new Error(
      "Predictor variation is zero or too small relative to its offset for reliable regression. Review units.",
    );
  const slope = sum(a.centered.map((v, i) => v * b.centered[i]!)) / a.ss,
    intercept = b.mean - slope * a.mean,
    fitted = a.centered.map((v) => b.mean + slope * v),
    residuals = b.centered.map((v, i) => v - slope * a.centered[i]!),
    sse = sum(residuals.map((v) => v * v)),
    df = x.length - 2,
    r = pearson(x, y),
    r2 = r.available
      ? numeric(r.value * r.value)
      : unavailable<number>("R² is undefined when Y is constant.");
  const reliable = sse > Math.max(b.ss, Number.MIN_VALUE) * (64 * Number.EPSILON) ** 2;
  const error = Math.sqrt(sse / df),
    slopeSE = error / Math.sqrt(a.ss),
    interceptSE = error * Math.hypot(1 / Math.sqrt(a.n), a.mean / Math.sqrt(a.ss));
  if (
    ![slope, intercept, ...fitted, ...residuals, slopeSE, interceptSE].every(
      Number.isFinite,
    )
  )
    throw new Error("Regression exceeded finite precision; rescale variables.");
  const t = slopeSE > 0 ? slope / slopeSE : 0;
  return {
    slope,
    intercept,
    r2,
    fitted,
    residuals,
    sse,
    df,
    error,
    slopeSE,
    interceptSE,
    t,
    p: reliable
      ? numeric(2 * studentSurvival(Math.abs(t), df))
      : unavailable<number>(
          "Perfect or numerically tiny residual variation: regression inference is withheld.",
        ),
    slopeCI: reliable
      ? interval(slope, studentCritical(confidence, df) * slopeSE)
      : unavailable<{ lower: number; upper: number }>(
          "Residual variation is too small for a reliable interval.",
        ),
    interceptCI: reliable
      ? interval(intercept, studentCritical(confidence, df) * interceptSE)
      : unavailable<{ lower: number; upper: number }>(
          "Residual variation is too small for a reliable interval.",
        ),
    reliable,
  };
}
export function anova(groups: readonly number[][]) {
  if (groups.length < 2 || groups.length > 8 || groups.some((g) => g.length < 2))
    throw new Error("ANOVA supports 2–8 groups with at least two observations each.");
  const all = groups.flat(),
    origin = all[0]!,
    parts = groups.map(sample),
    grandShift = sum(all.map((v) => v - origin)) / all.length,
    ssWithin = sum(parts.map((v) => v.ss)),
    ssBetween = sum(
      groups.map(
        (g) => g.length * (sum(g.map((v) => v - origin)) / g.length - grandShift) ** 2,
      ),
    ),
    df1 = groups.length - 1,
    df2 = all.length - groups.length,
    total = ssBetween + ssWithin;
  if (!(ssWithin > 0) || !(total > 0))
    throw new Error(
      "Within-group variation is zero; the standard ANOVA F model is degenerate.",
    );
  const f = ssBetween / df1 / (ssWithin / df2);
  return {
    f,
    df1,
    df2,
    p: fSurvival(f, df1, df2),
    ssWithin,
    ssBetween,
    eta2: ssBetween / total,
  };
}
export function chiSquare(observed: readonly number[][]) {
  const nr = observed.length,
    nc = observed[0]?.length ?? 0;
  if (
    nr < 2 ||
    nc < 2 ||
    nr > 10 ||
    nc > 10 ||
    observed.some(
      (r) => r.length !== nc || r.some((v) => !Number.isSafeInteger(v) || v < 0),
    )
  )
    throw new Error(
      "Chi-square supports rectangular 2–10 by 2–10 tables of nonnegative integer counts.",
    );
  const rows = observed.map(sum),
    cols = Array.from({ length: nc }, (_, j) => sum(observed.map((r) => r[j]!))),
    n = sum(rows);
  if (n > 20000 || rows.some((v) => v === 0) || cols.some((v) => v === 0))
    throw new Error("Zero margins or a total above 20,000 make this table unsupported.");
  const expected = rows.map((r) => cols.map((c) => (r * c) / n)),
    stat = sum(
      observed.flatMap((r, i) =>
        r.map((v, j) => (v - expected[i]![j]!) ** 2 / expected[i]![j]!),
      ),
    ),
    df = (nr - 1) * (nc - 1),
    sparse = expected.some((r) => r.some((v) => v < 5));
  return {
    stat,
    df,
    n,
    expected,
    sparse,
    p: sparse
      ? unavailable<number>(
          "At least one expected count is below 5. This conservative workspace withholds asymptotic inference; consider a justified exact or Monte Carlo method elsewhere.",
        )
      : numeric(chiSurvival(stat, df)),
    v: Math.sqrt(stat / (n * Math.min(nr - 1, nc - 1))),
    rows,
    cols,
  };
}
