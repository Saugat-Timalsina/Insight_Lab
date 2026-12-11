import type { AnalysisInput, AnalysisGraphic } from "@/types/analysis";
import type { ChartModel, PlotData, ViewCell, ScatterPoint } from "@/types/visualization";
import { histogram } from "@/lib/statistics/numeric";
import { pearson, deterministicSample, boxSummary } from "@/lib/visualization/statistics";
import { domain } from "@/lib/visualization/svg";
function model(
  input: AnalysisInput,
  title: string,
  plot: PlotData | null,
  xLabel: string,
  yLabel: string,
  headers: string[],
  rows: ViewCell[][],
): ChartModel {
  return {
    datasetId: input.provenance.datasetId,
    sourceKind: input.provenance.source.kind,
    methodVersion: "1.0",
    variables: input.provenance.columns.map((c) => ({ ...c, role: "analysis variable" })),
    spec: {
      kind: plot?.kind ?? "histogram",
      x: input.config.x,
      y: input.config.y,
      group: input.config.group,
      columns: [],
      categories: input.config.groups,
      bins: 20,
      aggregation: "none",
      timeUnit: "day",
      title,
      xLabel,
      yLabel,
    },
    title,
    xLabel,
    yLabel,
    counts: {
      total: input.counts.total,
      missing: input.counts.missing,
      invalid: input.counts.invalid,
      filtered: input.counts.filtered,
      eligible: input.counts.included,
      displayed:
        plot?.kind === "scatter"
          ? plot.points.length
          : plot?.kind === "histogram"
            ? plot.bins.length
            : plot?.kind === "box"
              ? plot.items.length
              : 0,
      aggregated: 0,
    },
    notes: [],
    summary: [],
    plot,
    unavailable: plot ? null : "No supported graphical values.",
    table: { headers, rows: rows.slice(0, 20), offset: 0, total: rows.length },
  };
}
export function analysisScatter(
  input: AnalysisInput,
  title: string,
  x: number[],
  y: number[],
  xLabel: string,
  yLabel: string,
  line?: { slope: number; intercept: number; label: string },
): AnalysisGraphic {
  const points: ScatterPoint[] = input.records.map((r, i) => ({
      row: r.row,
      group: "Included observations",
      x: x[i]!,
      y: y[i]!,
    })),
    shown = deterministicSample(points, 1000),
    xd = domain(x),
    ys = [...y];
  if (line) {
    const ends = xd.map((v) => line.intercept + line.slope * v);
    if (ends.every(Number.isFinite)) ys.push(...ends);
  }
  const plot: PlotData | null = x.length
    ? {
        kind: "scatter",
        points: shown,
        groups: ["Included observations"],
        xDomain: xd,
        yDomain: domain(ys),
        r: pearson(x, y),
      }
    : null;
  const graphic: AnalysisGraphic = {
    kind: "chart",
    model: model(
      input,
      title,
      plot,
      xLabel,
      yLabel,
      ["Source row", xLabel, yLabel],
      points.map((p) => [p.row, p.x, p.y]),
    ),
  };
  if (line) graphic.referenceLine = line;
  return graphic;
}
export function analysisHistogram(
  input: AnalysisInput,
  title: string,
  values: number[],
  label: string,
): AnalysisGraphic {
  const h = histogram(values);
  return {
    kind: "chart",
    model: model(
      input,
      title,
      h.available ? { kind: "histogram", bins: h.value } : null,
      label,
      "Count",
      ["Lower", "Upper", "Count"],
      h.available ? h.value.map((b) => [b.lower, b.upper, b.count]) : [],
    ),
  };
}
export function analysisBoxes(
  input: AnalysisInput,
  groups: { label: string; values: number[] }[],
  label: string,
): AnalysisGraphic {
  const items = groups
    .map((g) => boxSummary(g.values, g.label))
    .filter((v) => v !== null);
  return {
    kind: "chart",
    model: model(
      input,
      "Group distributions",
      items.length
        ? { kind: "box", items, domain: domain(groups.flatMap((g) => g.values)) }
        : null,
      "Group",
      label,
      ["Group", "n", "Q1", "Median", "Q3"],
      items.map((v) => [v.group, v.n, v.q1, v.median, v.q3]),
    ),
  };
}
