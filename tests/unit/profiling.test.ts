import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { parseCsv } from "@/lib/csv/parse";
import { profileTable, previewPage, columnDetail } from "@/lib/profiling/profile";
import { numericValue, validDate, protectedNumber } from "@/lib/profiling/inference";
const analyze = (csv: string) =>
  profileTable(parseCsv(csv), {
    id: "test",
    name: "local.csv",
    source: { kind: "local" },
    parseMs: 0,
  });
describe("conservative inference and profiling", () => {
  it("protects padded and unsafe integers; accepts scientific notation", () => {
    for (const s of ["001", "-01", "9007199254740993", "1e20"]) {
      expect(numericValue(s)).toBeNull();
      expect(protectedNumber(s)).toBe(true);
    }
    expect(numericValue("1e3")).toBe(1000);
    expect(numericValue(" -2.5e-1 ")).toBe(-0.25);
    expect(numericValue("12abc")).toBeNull();
    expect(numericValue("1,000")).toBeNull();
    expect(numericValue("1e999")).toBeNull();
    expect(numericValue("1e-999")).toBeNull();
  });
  it("validates actual calendar dates", () => {
    expect(validDate("2024-02-29")).toBe(true);
    expect(validDate("2025-02-29")).toBe(false);
    expect(validDate("2026-04-31")).toBe(false);
    expect(validDate("01/02/2026")).toBe(false);
  });
  it("covers every inferred type", () => {
    const a = analyze(
      "number,category,date,flag,mixed,empty\n1,A,2026-01-01,true,1,\n2,B,2026-01-02,FALSE,NA,",
    );
    expect(a.profile.columns.map((c) => c.type)).toEqual([
      "numeric",
      "categorical",
      "date-like",
      "boolean",
      "mixed",
      "unknown",
    ]);
  });
  it("reports missing, uniqueness, raw categories and relative frequencies", () => {
    const a = analyze("group,x\nA,1\nA,2\n,3\nB,4");
    const c = a.profile.columns[0]!;
    expect(c.missing).toBe(1);
    expect(c.unique).toBe(2);
    expect(a.profile.missing).toBe(1);
    expect(a.profile.rowsWithMissing).toBe(1);
    expect(a.profile.totalCells).toBe(8);
    expect(columnDetail(a, "c0", 0).frequency[0]).toEqual({
      value: "A",
      count: 2,
      proportion: 2 / 3,
    });
  });
  it("keeps NA literal and whitespace categories distinct", () => {
    const a = analyze('x,y\nNA,1\n A ,2\nA,3\n" ",4');
    expect(a.profile.columns[0]!.missing).toBe(1);
    expect(a.profile.columns[0]!.unique).toBe(3);
    expect(a.profile.columns[0]!.evidence.whitespace).toBe(1);
  });
  it("counts exact duplicate excess without delimiter collisions", () => {
    const a = analyze('a,b\n"x,y",z\nx,"y,z"\n"x,y",z');
    expect(a.profile.duplicates).toBe(1);
    expect(previewPage(a, 0).rows.map((r) => r.duplicate)).toEqual([false, false, true]);
  });
  it("treats named numeric identifiers as categorical by default", () => {
    const c = analyze("participant_id,value\n1,10\n2,20").profile.columns[0]!;
    expect(c.identifier).toBe(true);
    expect(c.type).toBe("categorical");
    expect(c.numeric).toBeNull();
  });
  it("does not infer every unique numeric measure to be an ID", () =>
    expect(analyze("height\n1\n2\n3").profile.columns[0]!.identifier).toBe(false));
  it("distinguishes all-missing from a constant", () => {
    const a = analyze("empty,constant\n,7\n ,7");
    expect(a.profile.columns[0]!.constant).toBe(false);
    expect(a.profile.columns[0]!.type).toBe("unknown");
    expect(a.profile.columns[1]!.constant).toBe(true);
  });
  it("reports incompatible entries in explicit numeric views", () => {
    const a = analyze("x,z\n1,a\n2,b\nNA,c\n,d\n001,e");
    const detail = columnDetail(a, "c0", 0);
    expect(detail.numeric.valid).toBe(2);
    expect(detail.numeric.missing).toBe(1);
    expect(detail.numeric.invalid).toBe(2);
  });
  it("keeps tables unmodified and bounds query pagination", () => {
    const t = parseCsv("x\n" + "1\n".repeat(25));
    const before = JSON.stringify(t);
    const a = profileTable(t, {
      id: "test",
      name: "file.csv",
      source: { kind: "local" },
      parseMs: 0,
    });
    expect(previewPage(a, 999).offset).toBe(20);
    expect(previewPage(a, -1).rows).toHaveLength(20);
    expect(() => columnDetail(a, "missing", 0)).toThrow();
    expect(JSON.stringify(t)).toBe(before);
  });
  it("handles prototype keys and HTML as literal values", () => {
    const a = analyze("__proto__,constructor\n<img src=x onerror=alert(1)>,=1+1");
    expect(a.profile.columns[0]!.name).toBe("__proto__");
    expect(columnDetail(a, "c0", 0).frequency[0]!.value).toContain("<img");
  });
  it("verifies all synthetic examples and raw/copy synchronization", () => {
    for (const [id, file] of [
      ["garden", "community-garden"],
      ["messy", "workshop-messy"],
      ["representation", "travel-representation"],
    ]) {
      const csv = readFileSync("public/datasets/" + file + ".csv", "utf8");
      const manifest = JSON.parse(
        readFileSync("public/datasets/" + file + ".provenance.json", "utf8"),
      );
      const bundled = JSON.parse(readFileSync("src/content/example-data.json", "utf8"));
      expect(bundled[id!]).toBe(csv);
      expect(analyze(csv).profile.rows).toBe(manifest.rowCount);
    }
  });
  it("validates the deliberately messy reference independently", () => {
    const a = analyze(readFileSync("public/datasets/workshop-messy.csv", "utf8"));
    expect(a.profile.rows).toBe(16);
    expect(a.profile.duplicates).toBe(2);
    expect(a.profile.missing).toBe(12);
    expect(columnDetail(a, "c3", 0).numeric).toMatchObject({
      valid: 13,
      missing: 1,
      invalid: 2,
    });
  });
});
describe("deterministic educational rules", () => {
  it("does not invent mixed types when every entry has the same invalid format", () => {
    const p = analyze("date,number\n2025-02-30,1e999\n2025-04-31,1e999").profile;
    expect(p.columns.map((c) => c.type)).toEqual(["categorical", "categorical"]);
    expect(p.diagnostics.some((d) => d.id.startsWith("mixed-"))).toBe(false);
    expect(p.diagnostics.some((d) => d.id === "date-c0")).toBe(true);
  });
  it("separates evidence, implications, investigation, limitations", () => {
    const a = analyze("id,x,group\n001,1,A\n002,,A\n001,1,A");
    expect(a.profile.diagnostics.map((d) => d.id)).toContain("duplicates");
    for (const d of a.profile.diagnostics) {
      for (const value of [d.observed, d.why, d.investigate, d.limitation])
        expect(value.length).toBeGreaterThan(10);
    }
    expect(a.profile).not.toHaveProperty("score");
  });
  it("flags mixed formats and constants without classifying them as errors", () => {
    const p = analyze("x,constant\n1,same\nunknown,same").profile;
    expect(p.diagnostics.some((d) => d.id === "mixed-c0")).toBe(true);
    expect(p.diagnostics.some((d) => d.id === "constant-c1")).toBe(true);
  });
  it("uses documented 90% imbalance and 30-row teaching prompts", () => {
    const p = analyze(
      "group\n" + Array.from({ length: 30 }, (_, i) => (i < 27 ? "A" : "B")).join("\n"),
    ).profile;
    expect(p.diagnostics.some((d) => d.id === "small")).toBe(false);
    expect(p.diagnostics.some((d) => d.id === "imbalance-c0")).toBe(true);
  });
  it("recognizes travel outlier and representation prompts without certifying bias", () => {
    const p = analyze(
      readFileSync("public/datasets/travel-representation.csv", "utf8"),
    ).profile;
    expect(p.diagnostics.some((d) => d.id === "outliers-c2")).toBe(true);
    expect(p.diagnostics.some((d) => d.id === "imbalance-c1")).toBe(true);
  });
});
