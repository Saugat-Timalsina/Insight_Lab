import { describe, it, expect } from "vitest";
import { parseReference } from "@/lib/csv/parse-reference";
import { summarizeReference } from "@/lib/statistics/summarize-reference";
describe("CSV integration spike", () => {
  it("preserves identifiers and quoted commas", () =>
    expect(parseReference('id,label\n001,"a,b"')).toEqual([
      ["id", "label"],
      ["001", "a,b"],
    ]));
  it("supports BOM and CRLF", () =>
    expect(parseReference("\uFEFFx,y\r\n1,2\r\n")[1]).toEqual(["1", "2"]));
  it("rejects broken quoting", () =>
    expect(() => parseReference('x,y\n1,"broken')).toThrow("malformed"));
  it("rejects inconsistent rows", () =>
    expect(() => parseReference("x,y\n1,2,3")).toThrow("inconsistent"));
  it("rejects header-only input", () =>
    expect(() => parseReference("x,y")).toThrow("header and data"));
});
describe("statistical library adapter", () => {
  it("matches an independent reference", () =>
    expect(summarizeReference([1, 2, 3, 4, 5])).toEqual({
      n: 5,
      mean: 3,
      sampleVariance: 2.5,
    }));
  it("handles constants without mutation", () => {
    const data = Object.freeze([7, 7, 7]);
    expect(summarizeReference(data).sampleVariance).toBe(0);
    expect(data).toEqual([7, 7, 7]);
  });
  it("rejects empty and singleton samples", () => {
    for (const values of [[], [1]])
      expect(() => summarizeReference(values)).toThrow("two observations");
  });
  it.each([NaN, Infinity, -Infinity])("rejects non-finite input %s", (value) =>
    expect(() => summarizeReference([1, value])).toThrow("finite"),
  );
  it("rejects overflow", () =>
    expect(() => summarizeReference([-1e308, 1e308])).toThrow("numeric limits"));
});
