import { available, unavailable, summarize } from "@/lib/statistics/numeric";
import type { Available } from "@/types/dataset";
import type { BoxItem } from "@/types/visualization";
function compensated(values: readonly number[]) {
  let sum = 0,
    correction = 0;
  for (const value of values) {
    const y = value - correction,
      next = sum + y;
    correction = next - sum - y;
    sum = next;
  }
  return sum;
}
function centered(values: readonly number[]) {
  const origin = values[0]!;
  let differences = values.map((v) => v - origin);
  if (!differences.every(Number.isFinite)) {
    const scale = Math.max(...values.map(Math.abs));
    differences = values.map((v) => v / scale);
  }
  const scale = Math.max(...differences.map(Math.abs));
  if (!scale) return null;
  const normalized = differences.map((v) => v / scale),
    mean = compensated(normalized) / values.length;
  const deviations = normalized.map((v) => v - mean),
    max = Math.max(...deviations.map(Math.abs));
  return max ? deviations.map((v) => v / max) : null;
}
export function pearson(x: readonly number[], y: readonly number[]): Available<number> {
  if (x.length !== y.length)
    return unavailable("Correlation needs equally sized paired observations.");
  if (x.length < 3)
    return unavailable("Exploratory correlation requires at least three complete pairs.");
  if (
    [...x, ...y].some(
      (v) => !Number.isFinite(v) || (v !== 0 && Math.abs(v) < 2.2250738585072014e-308),
    )
  )
    return unavailable(
      "These magnitudes exceed supported finite precision; review units.",
    );
  const a = centered(x),
    b = centered(y);
  if (!a || !b) return unavailable("Correlation is undefined for a constant variable.");
  const numerator = compensated(a.map((v, i) => v * b[i]!));
  const denominator =
    Math.sqrt(compensated(a.map((v) => v * v))) *
    Math.sqrt(compensated(b.map((v) => v * v)));
  const r = numerator / denominator;
  if (!Number.isFinite(r) || Math.abs(r) > 1 + 1e-12)
    return unavailable("Correlation could not be represented reliably.");
  return available(Math.max(-1, Math.min(1, r)));
}
export function deterministicSample<T>(values: readonly T[], limit: number): T[] {
  if (values.length <= limit) return [...values];
  return Array.from(
    { length: limit },
    (_, i) => values[Math.floor((i * (values.length - 1)) / (limit - 1))]!,
  );
}
export function boxSummary(values: readonly number[], group: string): BoxItem | null {
  const s = summarize(values);
  if (
    !s.q1.available ||
    !s.q3.available ||
    !s.median.available ||
    !s.min.available ||
    !s.max.available
  )
    return null;
  const out = s.outliers;
  const inside = out.available
    ? values.filter((v) => v >= out.value.lowerFence && v <= out.value.upperFence)
    : values;
  const unusual = out.available
    ? values
        .filter((v) => v < out.value.lowerFence || v > out.value.upperFence)
        .sort((a, b) => a - b)
    : [];
  // Interpolated quartiles can extend beyond observed inliers. Preserve both
  // the observations and a display endpoint that cannot reverse into the box.
  const observedLow = Math.min(...inside),
    observedHigh = Math.max(...inside);
  const low = Math.min(s.q1.value, observedLow),
    high = Math.max(s.q3.value, observedHigh);
  const clamped = low !== observedLow || high !== observedHigh;
  return {
    group,
    n: values.length,
    min: s.min.value,
    max: s.max.value,
    q1: s.q1.value,
    median: s.median.value,
    q3: s.q3.value,
    low,
    high,
    observedLow,
    observedHigh,
    outliers: deterministicSample(unusual, 100),
    outlierCount: out.available ? available(out.value.count) : unavailable(out.reason),
    whiskerPolicy: out.available
      ? clamped
        ? "Quartile-clamped display endpoint; observed non-outlier extremes reported separately"
        : "Observed values within strict 1.5 × IQR fences"
      : "Observed range; IQR screening unavailable",
  };
}
export function aggregate(
  values: readonly number[],
  method: "mean" | "sum",
): Available<number> {
  const s = summarize(values);
  if (!s.mean.available) return s.mean;
  const value = method === "mean" ? s.mean.value : s.mean.value * values.length;
  return Number.isFinite(value)
    ? available(value)
    : unavailable("The aggregate exceeds supported finite numeric precision.");
}
