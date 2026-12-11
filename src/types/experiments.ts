import type { Available } from "./dataset";
import type { ChartModel, ViewCell } from "./visualization";
export type ExperimentId =
  | "simpson"
  | "sampling"
  | "confounding"
  | "causation"
  | "outlier"
  | "misleading"
  | "missing"
  | "multiple";
export type Parameters = Record<string, number | string>;
export type ExperimentConfig = { id: ExperimentId; seed: number; parameters: Parameters };
export type Control = {
  key: string;
  label: string;
  help: string;
  initial: number | string;
  min?: number;
  max?: number;
  step?: number;
  options?: readonly string[];
};
export type ExperimentDefinition = {
  id: ExperimentId;
  title: string;
  difficulty: "Beginner" | "Intermediate";
  introduction: string;
  objectives: string[];
  prediction: string;
  reflection: string;
  explanation: string[];
  assumptions: string[];
  limitations: string[];
  references: { title: string; url: string }[];
  controls: Control[];
};
export type ResultTable = { title: string; headers: string[]; rows: ViewCell[][] };
export type ExperimentChart = {
  model: ChartModel;
  distortion?: { kind: "truncated" | "nominal"; baseline: number };
};
export type ExperimentResult = {
  version: "1.0";
  config: ExperimentConfig;
  metrics: { label: string; value: Available<number>; unit?: string }[];
  tables: ResultTable[];
  charts: ExperimentChart[];
  observations: string[];
  equations: string[];
  diagram?: { nodes: string[]; edges: [string, string][]; caption: string };
};
