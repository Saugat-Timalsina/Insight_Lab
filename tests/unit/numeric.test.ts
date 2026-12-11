import { describe, it, expect } from "vitest";
import { summarize, quantile7, histogram } from "@/lib/statistics/numeric";
function value(
  result: { available: true; value: number } | { available: false; reason: string },
) {
  if (!result.available) throw new Error(result.reason);
  return result.value;
}
describe("independent numeric references", () => {
  it("does not silently summarize subnormal magnitudes", () => {
    const s = summarize([5e-324, 1e-323]);
    expect(s.mean.available).toBe(false);
    expect(s.sd.available).toBe(false);
    expect(s.min).toEqual({ available: true, value: 5e-324 });
  });
  it("matches [1,2,3,4,5]", () => {
    const s = summarize([1, 2, 3, 4, 5], 2, 1);
    expect(s.valid).toBe(5);
    expect(s.missing).toBe(2);
    expect(s.invalid).toBe(1);
    expect(value(s.mean)).toBe(3);
    expect(value(s.median)).toBe(3);
    expect(value(s.min)).toBe(1);
    expect(value(s.max)).toBe(5);
    expect(value(s.range)).toBe(4);
    expect(value(s.variance)).toBeCloseTo(2.5, 12);
    expect(value(s.sd)).toBeCloseTo(1.5811388300841898, 12);
    expect(value(s.q1)).toBe(2);
    expect(value(s.q3)).toBe(4);
    expect(value(s.iqr)).toBe(2);
  });
  it("uses Type 7 even-length quartiles", () => {
    expect(quantile7([1, 2, 3, 4], 0.25)).toBe(1.75);
    expect(quantile7([1, 2, 3, 4], 0.75)).toBe(3.25);
  });
  it("flags only 100 with the documented fences", () => {
    const s = summarize([1, 2, 3, 4, 100]);
    expect(s.outliers).toEqual({
      available: true,
      value: { count: 1, lowerFence: -1, upperFence: 7 },
    });
  });
  it("does not flag values exactly on fences", () => {
    const s = summarize([-2, 1, 2, 3, 4, 5, 8]);
    if (s.outliers.available) expect(s.outliers.value.count).toBe(0);
  });
  it("handles constants, empty, and singleton samples explicitly", () => {
    expect(value(summarize([7, 7, 7, 7]).sd)).toBe(0);
    expect(summarize([7, 7, 7, 7]).outliers.available).toBe(false);
    expect(summarize([]).mean.available).toBe(false);
    expect(value(summarize([5]).q1)).toBe(5);
    expect(summarize([5]).sd.available).toBe(false);
  });
  it("is stable under a large common offset", () => {
    const s = summarize([1, 2, 3, 4, 5].map((v) => v + 1e12));
    expect(value(s.mean)).toBe(1e12 + 3);
    expect(value(s.variance)).toBeCloseTo(2.5, 12);
  });
  it("supports tiny spread without silently reporting zero variance", () => {
    const s = summarize([1e-300, 2e-300, 3e-300]);
    expect(value(s.sd) / 1e-300).toBeCloseTo(1, 12);
    expect(s.variance.available).toBe(false);
  });
  it("returns explicit unavailable states for overflowing range/variance", () => {
    const s = summarize([-1e308, 1e308]);
    expect(value(s.mean)).toBe(0);
    expect(s.range.available).toBe(false);
    expect(s.variance.available).toBe(false);
    expect(s.histogram.available).toBe(false);
  });
  it("rejects nonfinite input", () => {
    for (const n of [NaN, Infinity, -Infinity])
      expect(() => summarize([1, n])).toThrow("finite");
  });
  it("does not mutate inputs and is order-invariant", () => {
    const input = Object.freeze([9, -2, 4, 1]);
    expect(summarize(input)).toEqual(summarize([...input].reverse()));
    expect(input).toEqual([9, -2, 4, 1]);
  });
  it("histogram counts sum to n, includes maximum and supports constants", () => {
    for (const a of [
      [0, 1, 2, 3, 4],
      [7, 7],
      [-4, -2, 0, 2, 4],
    ]) {
      const h = histogram(a);
      expect(h.available).toBe(true);
      if (h.available) expect(h.value.reduce((s, b) => s + b.count, 0)).toBe(a.length);
    }
    expect(histogram([]).available).toBe(false);
  });
  it("assigns rounded histogram boundaries to the lower-inclusive bin", () => {
    const base = 1e12,
      ulp = 2 ** -13;
    const h = histogram([base, base + 2 * ulp, base + 4 * ulp, base + 5 * ulp]);
    expect(h.available).toBe(true);
    if (h.available) {
      expect(h.value[1]!.lower).toBe(base + 2 * ulp);
      expect(h.value.map((b) => b.count)).toEqual([1, 3]);
    }
  });
  it("rejects invalid quantile requests", () => {
    expect(() => quantile7([], 0)).toThrow();
    expect(() => quantile7([1], -1)).toThrow();
  });
});
