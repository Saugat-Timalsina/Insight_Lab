import type { AnalysisConfig, AnalysisInput } from "./analysis";
import type { ChartSpec, ChartModel, CategoryPage, ChartDownload } from "./visualization";
export type Available<T> =
  { available: true; value: T } | { available: false; reason: string };
export type ColumnType =
  "numeric" | "categorical" | "date-like" | "boolean" | "mixed" | "unknown";
export type HistogramBin = { lower: number; upper: number; count: number };
export type NumericSummary = {
  valid: number;
  missing: number;
  invalid: number;
  mean: Available<number>;
  median: Available<number>;
  min: Available<number>;
  max: Available<number>;
  range: Available<number>;
  variance: Available<number>;
  sd: Available<number>;
  q1: Available<number>;
  q3: Available<number>;
  iqr: Available<number>;
  outliers: Available<{ count: number; lowerFence: number; upperFence: number }>;
  histogram: Available<HistogramBin[]>;
};
export type TypeEvidence = {
  numeric: number;
  boolean: number;
  date: number;
  text: number;
  protected: number;
  invalidDates: number;
  invalidNumbers: number;
  whitespace: number;
};
export type ColumnProfile = {
  id: string;
  name: string;
  type: ColumnType;
  missing: number;
  present: number;
  unique: number;
  constant: boolean;
  identifier: boolean;
  identifierReasons: string[];
  evidence: TypeEvidence;
  numeric: NumericSummary | null;
  mostFrequentCount: number;
  modeTies: number;
};
export type Diagnostic = {
  id: string;
  columnId?: string;
  title: string;
  observed: string;
  why: string;
  investigate: string;
  limitation: string;
};
export type DatasetSource = { kind: "local" } | { kind: "synthetic"; exampleId: string };
export type DatasetProfile = {
  id: string;
  name: string;
  source: DatasetSource;
  rows: number;
  columnCount: number;
  missing: number;
  totalCells: number;
  rowsWithMissing: number;
  duplicates: number;
  skippedBlankRecords: number;
  columns: ColumnProfile[];
  diagnostics: Diagnostic[];
  timings: { parseMs: number; profileMs: number };
  methodVersion: "1.0";
};
export type Frequency = { value: string; count: number; proportion: number };
export type ColumnDetail = {
  columnId: string;
  numeric: NumericSummary;
  frequency: Frequency[];
  offset: number;
  totalCategories: number;
};
export type PreviewPage = {
  offset: number;
  total: number;
  rows: { index: number; cells: string[]; duplicate: boolean }[];
};
export type WorkerRequest =
  | { kind: "analysis-input"; jobId: string; requestId: number; config: AnalysisConfig }
  | { kind: "load"; jobId: string; file: File; source: DatasetSource }
  | { kind: "chart"; jobId: string; requestId: number; spec: ChartSpec; offset: number }
  | {
      kind: "categories";
      jobId: string;
      requestId: number;
      columnId: string;
      search: string;
      offset: number;
    }
  | {
      kind: "chart-export";
      jobId: string;
      requestId: number;
      spec: ChartSpec;
      format: "csv" | "json";
    }
  | { kind: "preview"; jobId: string; requestId: number; offset: number }
  | {
      kind: "column";
      jobId: string;
      requestId: number;
      columnId: string;
      offset: number;
    };
export type WorkerResponse =
  | { kind: "analysis-input"; jobId: string; requestId: number; input: AnalysisInput }
  | { kind: "progress"; jobId: string; stage: string; progress: number }
  | { kind: "ready"; jobId: string; profile: DatasetProfile }
  | { kind: "error"; jobId: string; message: string }
  | { kind: "chart"; jobId: string; requestId: number; model: ChartModel }
  | { kind: "categories"; jobId: string; requestId: number; page: CategoryPage }
  | { kind: "chart-export"; jobId: string; requestId: number; download: ChartDownload }
  | { kind: "preview"; jobId: string; requestId: number; page: PreviewPage }
  | { kind: "column"; jobId: string; requestId: number; detail: ColumnDetail }
  | { kind: "query-error"; jobId: string; requestId: number; message: string };
