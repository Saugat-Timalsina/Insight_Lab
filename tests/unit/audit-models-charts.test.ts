import { test, expect, afterAll } from "vitest";
import { writeFileSync } from "node:fs";
import { experiments, initialConfig } from "@/content/experiments";
import {
  runExperiment,
  missingProbabilities,
  familyProbability,
} from "@/lib/simulations/models";
import { parseCsv } from "@/lib/csv/parse";
import { profileTable } from "@/lib/profiling/profile";
import { prepareChart, chartPage } from "@/lib/visualization/transform";
import { defaultSpec } from "@/lib/visualization/recommendations";
import { chartSvg } from "@/lib/visualization/svg";
import { visualizationExport } from "@/lib/visualization/export";
const observations: unknown[] = [];
for (const d of experiments)
  test(`independent model contract: ${d.id}`, () => {
    const c = initialConfig(d.id);
    c.seed = 819271;
    const r = runExperiment(c);
    expect(r).toEqual(runExperiment(c));
    expect(r.version).toBe("1.0");
    for (const m of r.metrics)
      if (m.value.available) expect(Number.isFinite(m.value.value)).toBe(true);
    observations.push({ id: d.id, metrics: r.metrics });
    const metric = (label: string) => {
      const m = r.metrics.find((m) => m.label === label)!.value;
      if (!m.available) throw new Error(m.reason);
      return m.value;
    };
    if (d.id === "sampling") {
      expect(metric("Population mean")).toBeCloseTo(
        40 + 0.2 * (c.parameters.gap as number),
        10,
      );
    }
    if (d.id === "causation") {
      for (const model of ["Direct effect", "Common cause", "Reverse causation"]) {
        const cfg = structuredClone(c);
        cfg.parameters.model = model;
        const result = runExperiment(cfg);
        const v = result.metrics.find(
          (m) => m.label === "Exact paired model effect (+dose minus −dose)",
        )!.value;
        expect(v.available && v.value).toBeCloseTo(
          model === "Direct effect"
            ? 2 * (cfg.parameters.dose as number) * (cfg.parameters.a as number)
            : 0,
          10,
        );
      }
    }
    if (d.id === "confounding") {
      c.parameters.noiseY = 0;
      const r = runExperiment(c),
        v = r.metrics.find((m) => m.label === "Z-adjusted slope")!.value;
      expect(v.available && v.value).toBeCloseTo(c.parameters.beta as number, 10);
    }
    if (d.id === "simpson") {
      c.parameters.noise = 0;
      const r = runExperiment(c);
      for (const v of r.metrics.slice(0, 2))
        expect(v.value.available && v.value.value).toBeCloseTo(1, 10);
    }
    if (d.id === "multiple") {
      const m = c.parameters.tests as number,
        a = c.parameters.alpha as number;
      expect(metric("Theoretical family-wise error")).toBeCloseTo(
        1 - Math.pow(1 - a, m),
        12,
      );
      const se = metric("Theoretical Monte Carlo SE (unadjusted)");
      expect(
        Math.abs(
          metric("Simulated family-wise error") - metric("Theoretical family-wise error"),
        ),
      ).toBeLessThan(5 * se + 0.001);
    }
  });
test("mechanism definitions and calibration are independent of simulated masks", () => {
  const y = Array.from({ length: 100 }, (_, i) => i / 10),
    groups = y.map((_, i) => (i < 80 ? "A" : "B"));
  for (const kind of ["MCAR", "MAR", "MNAR"]) {
    const p = missingProbabilities(y, groups, 0.25, 0.8, kind);
    expect(p.reduce((a, b) => a + b, 0) / 100).toBeCloseTo(0.25, 12);
    if (kind === "MCAR") expect(new Set(p).size).toBe(1);
    if (kind === "MAR") expect(p[99]).toBeGreaterThan(p[0]!);
    if (kind === "MNAR")
      for (let j = 1; j < p.length; j++) expect(p[j]).toBeGreaterThan(p[j - 1]!);
  }
  expect(familyProbability(20, 0.05)).toBeCloseTo(0.6415140775914581, 12);
  expect(familyProbability(20, 0.05, true)).toBe(0.05);
});
const csv =
  "day,group,x,y\n2026-01-03,A,1,9\n2026-01-01,A,2,8\n2026-01-01,A,3,7\n2026-01-05,B,4,6\n2026-01-06,B,5,5\n2026-01-07,B,,4\n2026-01-08,B,7,";
const data = () =>
  profileTable(parseCsv(csv), {
    id: "audit-plot",
    name: "original-audit.csv",
    source: { kind: "synthetic", exampleId: "audit-v1" },
    parseMs: 0,
  });
for (const kind of ["scatter", "histogram", "bar", "box", "line", "heatmap"] as const)
  test(`independent transformation/export: ${kind}`, () => {
    const a = data(),
      s = defaultSpec(a.profile, kind);
    Object.assign(s, {
      x: kind === "bar" ? "c1" : kind === "line" ? "c0" : "c2",
      y: "c3",
      group: "",
      columns: ["c2", "c3"],
      aggregation: kind === "bar" ? "mean" : kind === "line" ? "mean" : "none",
      bins: 3,
    });
    const p = prepareChart(a, s),
      m = chartPage(p, 0);
    expect(m.unavailable).toBeNull();
    expect(m.counts.total).toBe(7);
    expect(m.counts.total).toBe(
      m.counts.missing + m.counts.invalid + m.counts.filtered + m.counts.eligible,
    );
    if (m.plot?.kind === "scatter") {
      expect(m.counts.eligible).toBe(5);
      expect(m.plot.r.available && m.plot.r.value).toBeCloseTo(-1, 12);
      expect(p.rows).toHaveLength(5);
    }
    if (m.plot?.kind === "histogram") {
      expect(m.plot.bins.map((b) => b.count)).toEqual([2, 2, 2]);
      expect(m.plot.bins[0]!.lower).toBe(1);
      expect(m.plot.bins.at(-1)!.upper).toBe(7);
    }
    if (m.plot?.kind === "bar") {
      expect(m.plot.items.map((v) => v.category)).toEqual(["A", "B"]);
      expect(m.plot.items.map((v) => v.value)).toEqual([8, 5]);
      expect(m.plot.items.map((v) => v.n)).toEqual([3, 3]);
    }
    if (m.plot?.kind === "box") {
      expect(m.plot.items[0]!.n).toBe(6);
      expect(m.plot.items[0]!.q1).toBe(2.25);
      expect(m.plot.items[0]!.median).toBe(3.5);
      expect(m.plot.items[0]!.q3).toBe(4.75);
    }
    if (m.plot?.kind === "line") {
      expect(m.plot.series[0]!.points.map((v) => v.label)).toEqual([
        "2026-01-01",
        "2026-01-03",
        "2026-01-05",
        "2026-01-06",
        "2026-01-07",
      ]);
      expect(m.plot.series[0]!.points[0]!.value).toBe(7.5);
      expect(m.plot.series[0]!.points[1]!.gapBefore).toBe(true);
    }
    if (m.plot?.kind === "heatmap") {
      const cross = m.plot.cells.find((v) => v.i === 0 && v.j === 1)!;
      expect(cross.n).toBe(5);
      expect(cross.missing).toBe(2);
      expect(cross.r.available && cross.r.value).toBeCloseTo(-1, 12);
      expect(m.plot.cells.filter((v) => v.i === v.j).map((v) => v.n)).toEqual([6, 6]);
    }
    const svg = chartSvg(m),
      exp = visualizationExport(p, "json");
    expect(svg).not.toMatch(/NaN|Infinity|<script|foreignObject/);
    expect(JSON.parse(exp.text).configuration).toEqual(s);
    expect(visualizationExport(p, "csv").text).toContain('"');
    observations.push({ chart: kind, counts: m.counts });
  });
afterAll(() => {
  if (process.env.INSIGHTLAB_AUDIT_EVIDENCE === "1")
    writeFileSync(
      "work/audit/model-chart-observations-final.json",
      JSON.stringify(observations, null, 2) + "\n",
    );
});
for (const d of experiments)
  test(`fresh boundary sweep: ${d.id}`, () => {
    const base = initialConfig(d.id);
    base.seed = 20261210;
    for (const control of d.controls)
      for (const value of control.options ?? [control.min!, control.max!]) {
        const c = structuredClone(base);
        c.parameters[control.key] = value;
        const r = runExperiment(c);
        expect(r.config).toEqual(c);
        for (const m of r.metrics)
          if (m.value.available)
            expect(
              Number.isFinite(m.value.value),
              `${d.id}/${control.key}/${value}`,
            ).toBe(true);
        expect(JSON.stringify(r)).not.toMatch(/NaN|Infinity/);
      }
  });
