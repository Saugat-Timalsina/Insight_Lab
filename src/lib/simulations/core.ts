import { available, unavailable, summarize, histogram } from "@/lib/statistics/numeric";
import { pearson } from "@/lib/visualization/statistics";
import { domain } from "@/lib/visualization/svg";
import { definition } from "@/content/experiments";
import type { Available } from "@/types/dataset";
import type {
  ExperimentConfig,
  ExperimentResult,
  ResultTable,
} from "@/types/experiments";
import type { ChartModel, PlotData, ScatterPoint, ViewCell } from "@/types/visualization";
export const MODEL_VERSION = "1.0";
export const MAX_SEED = 2147483646;
export function random(seed: number, stream = 0) {
  if (
    !Number.isInteger(seed) ||
    seed < 1 ||
    seed > MAX_SEED ||
    !Number.isInteger(stream) ||
    stream < 0 ||
    stream > 10000
  )
    throw new Error("Invalid random seed or stream.");
  let state = ((seed - 1 + 104729 * stream) % MAX_SEED) + 1;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}
export function validate(config: ExperimentConfig): void {
  random(config.seed);
  const d = definition(config.id);
  if (
    !config.parameters ||
    typeof config.parameters !== "object" ||
    Array.isArray(config.parameters)
  )
    throw new Error("Invalid parameters.");
  if (Object.keys(config.parameters).length !== d.controls.length)
    throw new Error("Unexpected parameter count.");
  for (const c of d.controls) {
    const v = config.parameters[c.key];
    if (c.options) {
      if (typeof v !== "string" || !c.options.includes(v))
        throw new Error(`Invalid ${c.label}.`);
    } else if (
      typeof v !== "number" ||
      !Number.isFinite(v) ||
      v < c.min! ||
      v > c.max! ||
      Math.abs((v - c.min!) / c.step! - Math.round((v - c.min!) / c.step!)) > 1e-7
    )
      throw new Error(`Invalid ${c.label}.`);
  }
}
export function value(a: Available<number>): number {
  if (!a.available) throw new Error(a.reason);
  return a.value;
}
export function cell(a: Available<number>): ViewCell {
  return a.available ? a.value : `Unavailable: ${a.reason}`;
}
export function mean(a: readonly number[]) {
  return summarize(a).mean;
}
export function ols(x: readonly number[], y: readonly number[]) {
  const invalid = unavailable<number>(
    "Need at least three paired finite observations with varying X.",
  );
  if (
    x.length !== y.length ||
    x.length < 3 ||
    [...x, ...y].some((v) => !Number.isFinite(v))
  )
    return { slope: invalid, intercept: invalid, r2: invalid };
  const mx = value(mean(x)),
    my = value(mean(y));
  const xx = x.reduce((s, v) => s + (v - mx) ** 2, 0),
    xy = x.reduce((s, v, i) => s + (v - mx) * (y[i]! - my), 0);
  if (!(xx > 0) || !Number.isFinite(xx) || !Number.isFinite(xy))
    return { slope: invalid, intercept: invalid, r2: invalid };
  const b = xy / xx,
    a = my - b * mx,
    r = pearson(x, y);
  if (!Number.isFinite(b) || !Number.isFinite(a))
    return { slope: invalid, intercept: invalid, r2: invalid };
  return {
    slope: available(b),
    intercept: available(a),
    r2: r.available ? available(r.value ** 2) : r,
  };
}
export function regressionRow(label: string, p: readonly ScatterPoint[]): ViewCell[] {
  const x = p.map((v) => v.x),
    y = p.map((v) => v.y),
    fit = ols(x, y);
  return [
    label,
    p.length,
    cell(pearson(x, y)),
    cell(fit.slope),
    cell(fit.intercept),
    cell(fit.r2),
  ];
}
export const regressionHeaders = [
  "View",
  "n",
  "Pearson r",
  "OLS slope",
  "OLS intercept",
  "R²",
];
export function table(title: string, headers: string[], rows: ViewCell[][]): ResultTable {
  return { title, headers, rows };
}
export function chart(
  title: string,
  plot: PlotData | null,
  headers: string[],
  rows: ViewCell[][],
  xLabel: string,
  yLabel: string,
  total = rows.length,
): ChartModel {
  return {
    datasetId: "experiment",
    sourceKind: "synthetic",
    methodVersion: "1.0",
    variables: [],
    spec: {
      kind: plot?.kind ?? "scatter",
      x: "x",
      y: "y",
      group: "group",
      columns: [],
      categories: [],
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
      total,
      missing: 0,
      invalid: 0,
      filtered: 0,
      eligible: total,
      displayed:
        plot?.kind === "histogram"
          ? plot.bins.length
          : plot?.kind === "bar"
            ? plot.items.length
            : total,
      aggregated: 0,
    },
    notes: [],
    summary: [],
    plot,
    unavailable: plot ? null : "No eligible observations.",
    table: { headers, rows, offset: 0, total: rows.length },
  };
}
export function scatter(
  title: string,
  p: ScatterPoint[],
  xLabel = "X",
  yLabel = "Y",
  domains?: { x: [number, number]; y: [number, number] },
) {
  return chart(
    title,
    p.length
      ? {
          kind: "scatter",
          points: p,
          groups: [...new Set(p.map((v) => v.group))].sort(),
          xDomain: domains?.x ?? domain(p.map((v) => v.x)),
          yDomain: domains?.y ?? domain(p.map((v) => v.y)),
          r: pearson(
            p.map((v) => v.x),
            p.map((v) => v.y),
          ),
        }
      : null,
    ["Observation", "Group", xLabel, yLabel],
    p.map((v) => [v.row, v.group, v.x, v.y]),
    xLabel,
    yLabel,
  );
}
export function hist(title: string, a: number[], bins = 20, xLabel = "Value") {
  const h = histogram(a, bins);
  return chart(
    title,
    h.available ? { kind: "histogram", bins: h.value } : null,
    ["Lower boundary", "Upper boundary", "Count"],
    h.available ? h.value.map((b) => [b.lower, b.upper, b.count]) : [],
    xLabel,
    "Count",
    a.length,
  );
}
export function bars(
  title: string,
  items: { category: string; value: number; n: number }[],
  yLabel = "Value",
) {
  return chart(
    title,
    { kind: "bar", items },
    ["Category", yLabel, "n"],
    items.map((v) => [v.category, v.value, v.n]),
    "Category",
    yLabel,
    items.reduce((s, v) => s + v.n, 0),
  );
}
export function result(config: ExperimentConfig): ExperimentResult {
  return {
    version: MODEL_VERSION,
    config: structuredClone(config),
    metrics: [],
    charts: [],
    tables: [],
    observations: [],
    equations: [],
  };
}
export type Unit = { id: number; group: string; y: number };
export function population(seed: number, gap: number): Unit[] {
  const rng = random(seed, 1),
    units: Unit[] = [];
  for (const [group, n, center] of [
    ["A", 800, 40],
    ["B", 200, 40 + gap],
  ] as const) {
    const residual = Array.from({ length: n }, () => 20 * rng() - 10),
      offset = value(mean(residual));
    residual.forEach((v) =>
      units.push({ id: units.length + 1, group, y: center + v - offset }),
    );
  }
  return units;
}
export function weightedSample(
  pop: Unit[],
  n: number,
  weightB: number,
  rng: () => number,
): Unit[] {
  const keys = pop
    .map((u) => ({ u, key: -Math.log(rng()) / (u.group === "A" ? 1 : weightB) }))
    .filter((k) => Number.isFinite(k.key));
  if (n > keys.length)
    throw new Error("Sample exceeds the population with positive selection weight.");
  return keys
    .sort((a, b) => a.key - b.key || a.u.id - b.u.id)
    .slice(0, n)
    .map((k) => k.u);
}
