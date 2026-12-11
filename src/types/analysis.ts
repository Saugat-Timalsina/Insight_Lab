import type { Available, DatasetSource, NumericSummary } from "./dataset";
import type { ChartModel, ViewCell } from "./visualization";
export type StatisticalMethod =
  | "descriptive"
  | "pearson"
  | "spearman"
  | "regression"
  | "welch"
  | "paired"
  | "anova"
  | "chi-square";
export type AnalysisConfig = {
  method: StatisticalMethod;
  objective: "describe" | "associate" | "predict" | "compare" | "categorical";
  x: string;
  y: string;
  group: string;
  groups: string[];
  pairId: string;
  confidence: 0.9 | 0.95 | 0.99;
  seed: number;
  design: {
    study: "unknown" | "observational" | "randomized" | "nonrandomized";
    units: "unknown" | "independent" | "clustered";
    sampling: "unknown" | "probability" | "convenience";
    aligned: boolean;
    paired: boolean;
    measurement: boolean;
    equalVariance: boolean;
    distribution: boolean;
    linear: boolean;
    comparison: "unknown" | "independent" | "paired";
  };
};
export type AnalysisCounts = {
  total: number;
  missing: number;
  invalid: number;
  filtered: number;
  included: number;
};
export type AnalysisProvenance = {
  datasetId: string;
  source: DatasetSource;
  totalRows: number;
  columns: { id: string; name: string; type: string }[];
  engineVersion: "1.0";
  inputVersion: "1.0";
  pairing: {
    columnId: string;
    sourceRowsValidated: number;
    format: "wide-one-row-per-id";
  } | null;
};
export type AnalysisInput = {
  version: "1.0";
  config: AnalysisConfig;
  provenance: AnalysisProvenance;
  counts: AnalysisCounts;
  records: {
    row: number;
    x: number | null;
    y: number | null;
    group: string;
    categoryX: string;
    categoryY: string;
  }[];
};
export type AnalysisMeasure = {
  id: string;
  label: string;
  value: Available<number>;
  qualifier?: "<";
  meaning: string;
};
export type AnalysisInterval = {
  label: string;
  estimand: string;
  level: number;
  bounds: Available<{ lower: number; upper: number }>;
  method: string;
};
export type AnalysisTable = {
  id: string;
  title: string;
  headers: string[];
  rows: ViewCell[][];
  total: number;
  offset: number;
};
export type AnalysisGraphic =
  | {
      kind: "chart";
      model: ChartModel;
      referenceLine?: { slope: number; intercept: number; label: string };
    }
  | {
      kind: "contingency";
      title: string;
      rows: string[];
      columns: string[];
      observed: number[][];
    };
export type AnalysisNotice = {
  id: string;
  kind: "observed" | "design" | "limitation";
  title: string;
  detail: string;
};
export type AnalysisResult = {
  schemaVersion: "1.0";
  engineVersion: "1.0";
  method: StatisticalMethod;
  config: AnalysisConfig;
  provenance: AnalysisProvenance;
  counts: AnalysisCounts;
  includedRows: number[];
  measures: AnalysisMeasure[];
  intervals: AnalysisInterval[];
  tables: AnalysisTable[];
  graphics: AnalysisGraphic[];
  assumptions: AnalysisNotice[];
  warnings: string[];
  limitations: string[];
  inference: string;
  unavailable: string | null;
  reproducibility: { seed: number; permutations: number; procedure: string };
};
export type PreparedAnalysis = { result: AnalysisResult; fullTables: AnalysisTable[] };
export type GroupSummary = { label: string; values: number[]; summary: NumericSummary };
