import type { Available, HistogramBin } from "./dataset";
export type ChartKind = "scatter" | "histogram" | "bar" | "box" | "line" | "heatmap";
export type Aggregation = "none" | "count" | "mean" | "sum";
export type ChartSpec = {
  kind: ChartKind;
  x: string;
  y: string;
  group: string;
  columns: string[];
  categories: string[];
  bins: number;
  aggregation: Aggregation;
  timeUnit: "day" | "month" | "year";
  title: string;
  xLabel: string;
  yLabel: string;
};
export type ChartCounts = {
  total: number;
  missing: number;
  invalid: number;
  filtered: number;
  eligible: number;
  displayed: number;
  aggregated: number;
};
export type ChartNote = {
  id: string;
  status: "observed" | "consider";
  title: string;
  detail: string;
};
export type ScatterPoint = { x: number; y: number; group: string; row: number };
export type BoxItem = {
  group: string;
  n: number;
  min: number;
  max: number;
  q1: number;
  median: number;
  q3: number;
  low: number;
  high: number;
  observedLow: number;
  observedHigh: number;
  outliers: number[];
  outlierCount: Available<number>;
  whiskerPolicy: string;
};
export type LinePoint = {
  time: number;
  value: number;
  n: number;
  label: string;
  gapBefore: boolean;
};
export type PlotData =
  | {
      kind: "scatter";
      points: ScatterPoint[];
      groups: string[];
      xDomain: [number, number];
      yDomain: [number, number];
      r: Available<number>;
    }
  | { kind: "histogram"; bins: HistogramBin[] }
  | { kind: "bar"; items: { category: string; value: number; n: number }[] }
  | { kind: "box"; items: BoxItem[]; domain: [number, number] }
  | {
      kind: "line";
      period: ChartSpec["timeUnit"];
      series: { group: string; points: LinePoint[] }[];
      domain: [number, number];
    }
  | {
      kind: "heatmap";
      columns: { id: string; name: string }[];
      cells: {
        i: number;
        j: number;
        r: Available<number>;
        n: number;
        missing: number;
        invalid: number;
      }[];
    };
export type ViewCell = string | number | null;
export type ChartModel = {
  datasetId: string;
  sourceKind: "local" | "synthetic";
  variables: { id: string; name: string; role: string }[];
  methodVersion: "1.0";
  spec: ChartSpec;
  title: string;
  xLabel: string;
  yLabel: string;
  counts: ChartCounts;
  notes: ChartNote[];
  summary: string[];
  plot: PlotData | null;
  unavailable: string | null;
  table: { headers: string[]; rows: ViewCell[][]; offset: number; total: number };
};
export type PreparedChart = {
  model: Omit<ChartModel, "table">;
  headers: string[];
  rows: ViewCell[][];
};
export type CategoryPage = {
  columnId: string;
  options: { value: string; count: number }[];
  offset: number;
  total: number;
};
export type ChartDownload = { filename: string; mime: string; text: string };
export type AnalyticalGoal =
  "relationship" | "distribution" | "compare" | "frequency" | "time" | "matrix";
export type Recommendation = {
  kind: ChartKind;
  why: string;
  question: string;
  limitation: string;
  alternatives: string;
};
