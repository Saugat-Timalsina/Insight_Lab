import { mean, sampleVariance } from "simple-statistics";
import type { ReferenceSummary } from "@/types/foundation-check";
// Integration spike only; full statistical contracts belong to subsequent phases.
export function summarizeReference(values: readonly number[]): ReferenceSummary {
  if (values.length < 2) throw new Error("At least two observations are required.");
  if (values.some((value) => !Number.isFinite(value)))
    throw new Error("Only finite values are supported.");
  const result = {
    n: values.length,
    mean: mean([...values]),
    sampleVariance: sampleVariance([...values]),
  };
  if (!Number.isFinite(result.mean) || !Number.isFinite(result.sampleVariance))
    throw new Error("The result exceeds numeric limits.");
  return result;
}
