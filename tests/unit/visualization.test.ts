import { describe, it, expect } from "vitest";
import { parseCsv } from "@/lib/csv/parse";
import { profileTable } from "@/lib/profiling/profile";
import { histogram } from "@/lib/statistics/numeric";
import {
  pearson,
  boxSummary,
  aggregate,
  deterministicSample,
} from "@/lib/visualization/statistics";
import { prepareChart, chartPage, categoryPage } from "@/lib/visualization/transform";
import { defaultSpec, recommend } from "@/lib/visualization/recommendations";
import { visualizationExport, csvCell } from "@/lib/visualization/export";
import { chartSvg, domain, timeDomain } from "@/lib/visualization/svg";
import type { ChartSpec, ChartKind } from "@/types/visualization";
const analyze = (csv: string) =>
  profileTable(parseCsv(csv), {
    id: "test",
    name: "synthetic.csv",
    source: { kind: "synthetic", exampleId: "test" },
    parseMs: 0,
  });
function make(csv: string, kind: ChartKind, changes: Partial<ChartSpec> = {}) {
  const a = analyze(csv);
  return prepareChart(a, { ...defaultSpec(a.profile, kind), ...changes });
}
function number(r: ReturnType<typeof pearson>) {
  if (!r.available) throw new Error(r.reason);
  return r.value;
}
describe("independent chart statistics", () => {
  it.each([
    [[1, 2, 3], [2, 4, 6], 1],
    [[1, 2, 3], [6, 4, 2], -1],
    [[-1, 0, 1], [1, 0, 1], 0],
  ] as const)("matches a hand-computed Pearson reference %j", (x, y, r) =>
    expect(number(pearson(x, y))).toBeCloseTo(r, 12),
  );
  it("retains small variation at a large offset", () =>
    expect(number(pearson([1e12 + 1, 1e12 + 2, 1e12 + 3], [8, 6, 4]))).toBeCloseTo(
      -1,
      12,
    ));
  it("scales tiny and huge finite inputs safely", () => {
    expect(number(pearson([1e-150, 2e-150, 3e-150], [1, 2, 3]))).toBeCloseTo(1, 12);
    expect(number(pearson([-1e308, 0, 1e308], [1, 2, 3]))).toBeCloseTo(1, 12);
  });
  it("rejects constants, insufficient, mismatched and unsupported observations", () => {
    for (const [x, y] of [
      [
        [1, 1, 1],
        [1, 2, 3],
      ],
      [
        [1, 2],
        [2, 4],
      ],
      [[1, 2, 3], [1]],
      [
        [Infinity, 2, 3],
        [1, 2, 3],
      ],
      [
        [5e-324, 1e-323, 2e-323],
        [1, 2, 3],
      ],
    ])
      expect(pearson(x!, y!).available).toBe(false);
  });
  it("defines Tukey-style observed whiskers and Type 7 quartiles", () =>
    expect(boxSummary([1, 2, 3, 4, 100], "A")).toMatchObject({
      n: 5,
      q1: 2,
      median: 3,
      q3: 4,
      low: 1,
      high: 4,
      min: 1,
      max: 100,
      outliers: [100],
      outlierCount: { available: true, value: 1 },
    }));
  it("uses disclosed range whiskers when screening is unsupported", () => {
    expect(boxSummary([1, 1, 1, 1, 2], "A")).toMatchObject({
      low: 1,
      high: 2,
      outlierCount: { available: false },
    });
    expect(boxSummary([5], "A")).toMatchObject({
      q1: 5,
      q3: 5,
      median: 5,
      low: 5,
      high: 5,
    });
    expect(boxSummary([5e-324], "A")).toBeNull();
  });
  it("supports explicit bins with lower-inclusive boundaries and inclusive final maximum", () => {
    expect(histogram([0, 1, 2, 3, 4], 2)).toEqual({
      available: true,
      value: [
        { lower: 0, upper: 2, count: 2 },
        { lower: 2, upper: 4, count: 3 },
      ],
    });
    expect(histogram([7, 7], 50)).toEqual({
      available: true,
      value: [{ lower: 7, upper: 7, count: 2 }],
    });
    for (const bins of [0, 51, 2.5, NaN])
      expect(histogram([1, 2], bins).available).toBe(false);
  });
  it("has an explicit unavailable state for nonfinite histogram inputs", () => {
    expect(histogram([Infinity], 2).available).toBe(false);
  });
  it("validates mean/sum without changing source observations", () => {
    const values = Object.freeze([1, 3, 8]);
    expect(number(aggregate(values, "mean"))).toBe(4);
    expect(number(aggregate(values, "sum"))).toBe(12);
    expect(aggregate([1e308, 1e308], "sum").available).toBe(false);
  });
  it("samples deterministic positions including both endpoints", () => {
    const data = Array.from({ length: 20000 }, (_, i) => i);
    const sample = deterministicSample(data, 1000);
    expect(sample).toHaveLength(1000);
    expect(sample[0]).toBe(0);
    expect(sample.at(-1)).toBe(19999);
    expect(new Set(sample).size).toBe(1000);
    expect(sample).toEqual(deterministicSample(data, 1000));
  });
  it("pads tiny constant domains relative to their units", () => {
    const d = domain([1e-200, 1e-200]);
    expect(d[0] / 1e-200).toBeCloseTo(0.9, 12);
    expect(d[1] / 1e-200).toBeCloseTo(1.1, 12);
  });
});
it("pads a single chronological point with calendar periods rather than epoch percentages", () => {
  const t = Date.parse("2026-01-01T00:00:00Z");
  expect(timeDomain([t], "day")).toEqual([
    Date.parse("2025-12-31T00:00:00Z"),
    Date.parse("2026-01-02T00:00:00Z"),
  ]);
});
it("keeps interpolated upper box boundaries outside displayed whiskers", () => {
  expect(boxSummary([18, 20, 24, 180], "A")).toMatchObject({
    q1: 19.5,
    q3: 63,
    observedLow: 18,
    observedHigh: 24,
    low: 18,
    high: 63,
    outliers: [180],
    outlierCount: { available: true, value: 1 },
  });
});
it("keeps interpolated lower box boundaries outside displayed whiskers", () => {
  expect(boxSummary([-180, -24, -20, -18], "A")).toMatchObject({
    q1: -63,
    q3: -19.5,
    observedLow: -24,
    observedHigh: -18,
    low: -63,
    high: -18,
    outliers: [-180],
  });
});
describe("prepared chart transformations", () => {
  const csv =
    "x,y,group,date\n1,2,A,2026-01-01\n2,4,A,2026-01-02\n,6,B,2026-01-03\n4,,B,2026-01-04\n5,10,B,2026-01-05\n6,12,A,2026-01-06";
  it("classifies paired missing and category exclusions without double counting", () => {
    const p = make(csv, "scatter", { group: "c2", categories: ["A"] });
    expect(p.model.unavailable).toBeNull();
    expect(p.model.counts).toEqual({
      total: 6,
      missing: 2,
      invalid: 0,
      filtered: 1,
      eligible: 3,
      displayed: 3,
      aggregated: 0,
    });
    expect(p.rows.map((r) => r[0])).toEqual([1, 2, 6]);
    expect(p.model.plot).toMatchObject({
      kind: "scatter",
      r: { available: true, value: 1 },
    });
  });
  it("retains full-data coefficients, domains, tables and exports behind sampled marks", () => {
    const a = analyze(
        "x,y\n" + Array.from({ length: 20000 }, (_, i) => `${i},${i * 2}`).join("\n"),
      ),
      p = prepareChart(a, defaultSpec(a.profile));
    expect(p.model.plot).toMatchObject({
      kind: "scatter",
      r: { available: true },
      xDomain: [0, 19999],
      yDomain: [0, 39998],
    });
    if (p.model.plot?.kind === "scatter")
      expect(number(p.model.plot.r)).toBeCloseTo(1, 12);
    expect(p.model.counts).toMatchObject({ eligible: 20000, displayed: 1000 });
    expect(p.rows).toHaveLength(20000);
    expect(chartPage(p, 21).table).toMatchObject({ offset: 20, total: 20000 });
    expect(chartPage(p, Infinity).table.offset).toBe(0);
    expect(visualizationExport(p, "csv").text.split("\r\n")).toHaveLength(20002);
  });
  it("does not coerce mixed or identifier-like variables", () => {
    const a = analyze("id,x,mixed\n001,1,1\n002,2,NA\n003,3,3"),
      s = defaultSpec(a.profile);
    for (const x of ["c0", "c2"]) {
      expect(prepareChart(a, { ...s, x, y: "c1" }).model.unavailable).toContain(
        "numeric measurement",
      );
    }
  });
  it("returns a reason for all-missing and unsupported numeric views", () => {
    expect(make("x,y\n,\n,", "scatter").model.unavailable).toBeTruthy();
    expect(make("x\n5e-324\n1e-323", "histogram").model.unavailable).toContain(
      "Subnormal",
    );
  });
  it("builds exact histogram counts and proportions", () => {
    const p = make("x\n0\n1\n2\n3\n4", "histogram", { bins: 2 });
    expect(p.rows).toEqual([
      [0, 2, "no", 2, 0.4],
      [2, 4, "yes", 3, 0.6],
    ]);
    expect(p.model.counts).toMatchObject({ eligible: 5, aggregated: 5, displayed: 2 });
  });
  it("aggregates categories by exact raw labels", () => {
    const csv = 'group,value\nA,1\nA,3\nB,10\n" A ",2';
    expect(make(csv, "bar").rows).toEqual([
      [" A ", 1, 1],
      ["A", 2, 2],
      ["B", 1, 1],
    ]);
    expect(make(csv, "bar", { aggregation: "mean", y: "c1" }).rows).toEqual([
      [" A ", 2, 1],
      ["A", 2, 2],
      ["B", 10, 1],
    ]);
    expect(make(csv, "bar", { aggregation: "sum", y: "c1" }).rows).toEqual([
      [" A ", 2, 1],
      ["A", 4, 2],
      ["B", 10, 1],
    ]);
  });
  it("requires an explicit category subset rather than dropping or merging", () => {
    const csv =
        "group,value\n" + Array.from({ length: 21 }, (_, i) => `G${i},${i}`).join("\n"),
      a = analyze(csv),
      s = defaultSpec(a.profile, "bar");
    expect(prepareChart(a, s).model.unavailable).toContain("Too many categories");
    const p = prepareChart(a, { ...s, categories: ["G1", "G2"] });
    expect(p.model.counts).toMatchObject({ eligible: 2, filtered: 19, displayed: 2 });
    expect(categoryPage(a, "c0", "G1", 0).total).toBe(11);
    expect(categoryPage(a, "c0", "", 20).options).toHaveLength(1);
  });
  it("prepares grouped boxes and full group counts", () => {
    const p = make("x,group\n1,A\n2,A\n3,A\n4,A\n100,A\n7,B", "box", { group: "c1" });
    expect(p.model.plot).toMatchObject({
      kind: "box",
      items: [
        { group: "A", n: 5, q1: 2, q3: 4, low: 1, high: 4, outliers: [100] },
        { group: "B", n: 1, low: 7, high: 7 },
      ],
    });
    expect(p.model.notes.some((n) => n.id === "sizes")).toBe(true);
  });
  it("honors independent box axis labels", () => {
    const p = make("value,g\n1,A\n2,A\n3,B", "box", { xLabel: "Study group" });
    expect(p.model.xLabel).toBe("Study group");
    expect(p.model.yLabel).toBe("value");
  });
  it("sorts dates, requires explicit aggregation for repeated periods and breaks gaps", () => {
    const csv = "date,value\n2026-01-03,10\n2026-01-01,1\n2026-01-01,5";
    expect(make(csv, "line").model.unavailable).toContain("explicit mean or sum");
    const p = make(csv, "line", { aggregation: "mean" });
    expect(p.model.plot).toMatchObject({
      kind: "line",
      series: [
        {
          points: [
            { label: "2026-01-01", value: 3, n: 2, gapBefore: false },
            { label: "2026-01-03", value: 10, n: 1, gapBefore: true },
          ],
        },
      ],
    });
    expect(make(csv, "line", { aggregation: "sum" }).rows[0]?.[2]).toBe(6);
    expect(
      make(csv, "line", { aggregation: "mean", timeUnit: "month" }).rows[0]?.[2],
    ).toBeCloseTo(16 / 3, 12);
  });
  it("does not interpret unordered labels as dates", () =>
    expect(
      make("category,value\nA,1\nB,2\nC,3", "line", { x: "c0", y: "c1" }).model
        .unavailable,
    ).toContain("validated ISO"));
  it("handles year zero without Date.UTC's 1900 shortcut", () =>
    expect(
      make("date,value\n0000-01-01,1\n0000-02-01,3", "line", {
        timeUnit: "year",
        aggregation: "mean",
      }).rows[0],
    ).toEqual(["0000", "All observations", 2, 2]));
  it("asks for explicit calendar aggregation above the line mark limit", () => {
    const csv =
      "date,value\n" +
      Array.from(
        { length: 1001 },
        (_, i) => `${new Date(Date.UTC(2020, 0, i + 1)).toISOString().slice(0, 10)},1`,
      ).join("\n");
    expect(make(csv, "line").model.unavailable).toContain("1,000");
    expect(
      make(csv, "line", { timeUnit: "month", aggregation: "mean" }).model.plot?.kind,
    ).toBe("line");
  });
  it("computes pairwise denominators and leaves constant diagonals unavailable", () => {
    const p = make("x,y,z\n1,2,5\n2,4,5\n3,,5\n4,8,5", "heatmap", {
      columns: ["c0", "c1", "c2"],
    });
    expect(p.model.counts).toMatchObject({ eligible: 3, missing: 1, displayed: 9 });
    expect(p.model.plot).toMatchObject({
      kind: "heatmap",
      cells: expect.arrayContaining([
        { i: 0, j: 1, r: { available: true, value: 1 }, n: 3, missing: 1, invalid: 0 },
        expect.objectContaining({
          i: 2,
          j: 2,
          r: expect.objectContaining({ available: false }),
          n: 4,
        }),
      ]),
    });
  });
  it("explains insufficient pairwise observations instead of inventing zero", () => {
    const p = make("x,y\n1,2\n2,4\n3,", "heatmap");
    expect(p.rows[1]?.[2]).toBeNull();
    expect(p.rows[1]?.[6]).toContain("at least three");
  });
  it("rejects unsupported variable IDs, excessive selections and unsafe chart kinds", () => {
    const a = analyze(csv),
      s = defaultSpec(a.profile, "heatmap");
    expect(
      prepareChart(a, { ...s, columns: ["c0", "c0"] }).model.unavailable,
    ).toBeTruthy();
    expect(
      prepareChart(a, { ...s, columns: ["missing", "c0"] }).model.unavailable,
    ).toBeTruthy();
    expect(
      prepareChart(a, { ...s, kind: "constructor" as ChartKind }).model.unavailable,
    ).toBeTruthy();
  });
  it("preserves all source fields and uses bounded pages", () => {
    const a = analyze(csv),
      before = JSON.stringify(a.table);
    for (const kind of ["scatter", "histogram", "bar", "box", "line", "heatmap"] as const)
      prepareChart(a, defaultSpec(a.profile, kind));
    expect(JSON.stringify(a.table)).toBe(before);
    expect(
      chartPage(prepareChart(a, defaultSpec(a.profile)), 0).table.rows.length,
    ).toBeLessThanOrEqual(20);
  });
});
describe("transparent recommendations and safe exports", () => {
  it("prioritizes compatible views for the analytical goal", () => {
    const a = analyze("x,y,g,date\n1,2,A,2026-01-01\n2,4,B,2026-01-02\n3,6,A,2026-01-03");
    for (const [goal, kind] of [
      ["relationship", "scatter"],
      ["distribution", "histogram"],
      ["compare", "box"],
      ["frequency", "bar"],
      ["time", "line"],
      ["matrix", "heatmap"],
    ] as const) {
      const r = recommend(a.profile, goal)[0]!;
      expect(r.kind).toBe(kind);
      expect(r.why && r.question && r.limitation && r.alternatives).toBeTruthy();
    }
  });
  it("offers no numeric chart for protected or mixed-only columns", () => {
    const p = analyze("id,mixed\n001,1\n002,A\n003,2").profile;
    expect(recommend(p, "relationship").map((r) => r.kind)).toEqual(["bar"]);
  });
  it.each(["=1+1", "+SUM(A1)", "-2", "@test", " \t=cmd", "\r\n=1", "\ttext"])(
    "neutralizes formula/control-prefixed textual cells %j",
    (s) => expect(csvCell(s).startsWith("\"'")).toBe(true),
  );
  it("quotes text safely and keeps actual numeric signs", () => {
    expect(csvCell('a,"b"\nc')).toBe('"a,""b""\nc"');
    expect(csvCell(-2)).toBe('"-2"');
    expect(csvCell(null)).toBe('""');
  });
  it("exports full methodology without a raw filename or hidden score", () => {
    const p = make("x\n1\n2\n3", "histogram"),
      file = visualizationExport(p, "json"),
      j = JSON.parse(file.text);
    expect(file.filename).toBe("insightlab-histogram-methodology.json");
    expect(j.counts.eligible).toBe(3);
    expect(j.variables).toEqual([{ id: "c0", name: "x", role: "X variable" }]);
    expect(j.configuration.bins).toBe(10);
    expect(file.text).not.toContain("synthetic.csv");
    expect(j.score).toBeUndefined();
  });
  it("escapes malicious chart text in self-contained SVG images", () => {
    const p = make("x\n1\n2\n3", "histogram", {
        title: '<script>alert("x")</script>',
        xLabel: '&<image href="https://bad.invalid"/>',
      }),
      svg = chartSvg(chartPage(p, 0));
    expect(svg).not.toContain("<script>");
    expect(svg).not.toContain("<image");
    expect(svg).not.toContain("foreignObject");
    expect(svg).toContain("&lt;script&gt;");
    expect(svg).toContain("&amp;&lt;image");
    expect(svg).not.toContain("NaN");
    expect(svg).not.toContain("Infinity");
  });
  it("never exports unavailable charts as fabricated results", () => {
    const p = make("id\n001\n002", "histogram");
    expect(() => visualizationExport(p, "csv")).toThrow("available");
  });
});
