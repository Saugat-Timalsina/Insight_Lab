import type { Available, NumericSummary, HistogramBin } from "@/types/dataset";
export const available = <T>(value: T): Available<T> => ({ available: true, value });
export const unavailable = <T>(reason: string): Available<T> => ({
  available: false,
  reason,
});
const finite = (value: number): Available<number> =>
  Number.isFinite(value)
    ? available(value)
    : unavailable("The result exceeds finite numeric precision.");
function sum(values: readonly number[]) {
  let total = 0,
    correction = 0;
  for (const value of values) {
    const adjusted = value - correction;
    const next = total + adjusted;
    correction = next - total - adjusted;
    total = next;
  }
  return total;
}
function average(values: readonly number[]) {
  const scale = Math.max(...values.map(Math.abs));
  return scale === 0 ? 0 : (sum(values.map((v) => v / scale)) / values.length) * scale;
}
export function quantile7(sorted: readonly number[], p: number): number {
  if (!sorted.length || !Number.isFinite(p) || p < 0 || p > 1)
    throw new Error("Quantile needs values and p in [0,1].");
  const h = (sorted.length - 1) * p,
    j = Math.floor(h),
    g = h - j;
  return (1 - g) * sorted[j]! + g * sorted[Math.min(j + 1, sorted.length - 1)]!;
}
export function histogram(
  values: readonly number[],
  requestedBins?: number,
): Available<HistogramBin[]> {
  if (
    requestedBins !== undefined &&
    (!Number.isInteger(requestedBins) || requestedBins < 1 || requestedBins > 50)
  )
    return unavailable("Choose an integer bin count from 1 to 50.");
  if (values.some((v) => !Number.isFinite(v)))
    return unavailable("Histogram observations must be finite.");
  if (!values.length) return unavailable("No valid numeric observations.");
  const min = Math.min(...values),
    max = Math.max(...values);
  if (min === max) return available([{ lower: min, upper: max, count: values.length }]);
  const range = max - min;
  if (!Number.isFinite(range))
    return unavailable("The numeric range is too large for finite histogram bins.");
  let count = requestedBins ?? Math.min(30, Math.ceil(Math.sqrt(values.length)));
  let edges: number[] = [];
  while (count >= 1) {
    edges = Array.from({ length: count + 1 }, (_, i) => min + range * (i / count));
    edges[count] = max;
    if (edges.every((v, i) => i === 0 || v > edges[i - 1]!)) break;
    count--;
  }
  if (count < 1)
    return unavailable("These values are too tightly spaced for distinct numeric bins.");
  const bins = Array.from({ length: count }, (_, i) => ({
    lower: edges[i]!,
    upper: edges[i + 1]!,
    count: 0,
  }));
  for (const v of values) {
    // Compare with the actual representable edges, including values exactly on a
    // rounded boundary. A range-ratio index can disagree with those edges.
    let low = 0,
      high = count - 1;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if (v < edges[middle + 1]!) high = middle;
      else low = middle + 1;
    }
    bins[low]!.count++;
  }
  return available(bins);
}
export function summarize(
  values: readonly number[],
  missing = 0,
  invalid = 0,
): NumericSummary {
  const none = unavailable<number>("No valid numeric observations.");
  if (!values.length)
    return {
      valid: 0,
      missing,
      invalid,
      mean: none,
      median: none,
      min: none,
      max: none,
      range: none,
      variance: none,
      sd: none,
      q1: none,
      q3: none,
      iqr: none,
      outliers: unavailable("No valid numeric observations."),
      histogram: unavailable("No valid numeric observations."),
    };
  if (values.some((v) => !Number.isFinite(v)))
    throw new Error("The statistical adapter accepts finite values only.");
  if (values.some((v) => v !== 0 && Math.abs(v) < 2.2250738585072014e-308)) {
    const reason =
      "Subnormal magnitudes need scaled units; derived summaries are unavailable at this precision.";
    const none = unavailable<number>(reason),
      min = Math.min(...values),
      max = Math.max(...values);
    return {
      valid: values.length,
      missing,
      invalid,
      min: finite(min),
      max: finite(max),
      range: finite(max - min),
      mean: none,
      median: none,
      variance: none,
      sd: none,
      q1: none,
      q3: none,
      iqr: none,
      outliers: unavailable(reason),
      histogram: unavailable(reason),
    };
  }
  const sorted = [...values].sort((a, b) => a - b),
    n = values.length;
  const origin = values[0]!,
    deltas = values.map((v) => v - origin);
  let mean: number, deviations: number[];
  if (deltas.every(Number.isFinite)) {
    const deltaMean = average(deltas);
    mean = origin + deltaMean;
    deviations = deltas.map((d) => d - deltaMean);
  } else {
    const scale = Math.max(...values.map(Math.abs));
    const normalized = values.map((v) => v / scale),
      m = average(normalized);
    mean = m * scale;
    deviations = normalized.map((v) => (v - m) * scale);
  }
  let sd: Available<number> = unavailable(
    "Sample standard deviation needs at least two valid observations.",
  );
  let variance: Available<number> = unavailable(
    "Sample variance needs at least two valid observations.",
  );
  if (n >= 2) {
    const scale = Math.max(...deviations.map(Math.abs));
    const value =
      scale === 0
        ? 0
        : scale * Math.sqrt(sum(deviations.map((d) => (d / scale) ** 2)) / (n - 1));
    sd = finite(value);
    const v = value * value;
    variance =
      v === 0 && value > 0
        ? unavailable("Variance is below finite numeric precision.")
        : finite(v);
  }
  const q1 = quantile7(sorted, 0.25),
    q3 = quantile7(sorted, 0.75),
    iqr = q3 - q1,
    min = sorted[0]!,
    max = sorted[n - 1]!;
  let outliers: NumericSummary["outliers"] = unavailable(
    n < 4
      ? "IQR screening needs at least four valid observations."
      : "IQR is zero or outside numeric precision; automatic outlier screening is unavailable.",
  );
  if (n >= 4 && iqr > 0 && Number.isFinite(iqr)) {
    const lower = q1 - 1.5 * iqr,
      upper = q3 + 1.5 * iqr;
    if (Number.isFinite(lower) && Number.isFinite(upper))
      outliers = available({
        count: values.filter((v) => v < lower || v > upper).length,
        lowerFence: lower,
        upperFence: upper,
      });
  }
  return {
    valid: n,
    missing,
    invalid,
    mean: finite(mean),
    median: finite(quantile7(sorted, 0.5)),
    min: finite(min),
    max: finite(max),
    range: finite(max - min),
    variance,
    sd,
    q1: finite(q1),
    q3: finite(q3),
    iqr: finite(iqr),
    outliers,
    histogram: histogram(values),
  };
}
