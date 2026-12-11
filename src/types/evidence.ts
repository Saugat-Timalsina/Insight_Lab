import type { AnalysisResult, StatisticalMethod } from "./analysis";
import type { DatasetProfile } from "./dataset";
import type { ChartModel } from "./visualization";
export const EVIDENCE_VERSION = "1.0" as const;
export type ClaimCategory =
  "descriptive" | "association" | "difference" | "prediction" | "causal" | "population";
export type Answer = "unknown" | "yes" | "no";
export type ResearchClaim = {
  question: string;
  population: string;
  statement: string;
  notes: string;
  limitations: string;
  category: ClaimCategory;
  variables: string[];
  method: StatisticalMethod | "none";
  direction: "unspecified" | "positive" | "negative" | "nonzero" | "zero";
  scope: "sample" | "population" | "other-setting";
  meaningConfirmed: boolean;
  analysisId: string;
  chartId: string;
  context: "learning" | "empirical";
  groupConclusion: "overall" | "selected-contrast" | "specific-pair" | "subgroup";
  contrastMatches: Answer;
  pMeaning: "unknown" | "model-tail" | "hypothesis-probability" | "chance-only";
  nullMeaning: "unknown" | "uncertain" | "proves-none";
  ciMeaning: "unknown" | "coverage" | "parameter-probability" | "observation-range";
  importance: "unknown" | "context" | "p-only";
  meaningfulThreshold: string;
  thresholdReason: string;
  alpha: 0.01 | 0.05 | 0.1;
  analysisCount: string;
  multiplicity: "unknown" | "single-planned" | "many-unaddressed" | "plan-described";
  predictionX: string;
  predictionValidation: "unknown" | "training-only" | "held-out";
};
export type StudyAssertions = {
  study: "unknown" | "observational" | "randomized" | "nonrandomized" | "other";
  sampling: "unknown" | "probability" | "convenience";
  units: "unknown" | "independent" | "clustered";
  randomAssignment: Answer;
  temporalOrder: Answer;
  identification: "unknown" | "randomized" | "observational";
  strategyNotes: string;
  confounding: "unknown" | "reviewed" | "unresolved";
  reverseCausation: "unknown" | "reviewed" | "unresolved";
  selection: "unknown" | "reviewed" | "unresolved";
  precisionReviewed: Answer;
  measurementReviewed: Answer;
};
export type SourceAssertions = {
  description: string;
  samplePopulation: string;
  timeCoverage: string;
  geography: string;
  definitions: string;
  reliability: "unknown" | "reviewed" | "limitations";
  populationFit: "unknown" | "aligned" | "mismatch";
  temporalFit: "unknown" | "aligned" | "mismatch";
  geographicFit: "unknown" | "aligned" | "mismatch";
};
export type AnalysisEvidence = Omit<AnalysisResult, "graphics" | "tables"> & {
  observedXRange: [number, number] | null;
  excludedRows: number[];
};
export type ChartEvidence = Pick<
  ChartModel,
  | "datasetId"
  | "methodVersion"
  | "sourceKind"
  | "spec"
  | "variables"
  | "counts"
  | "notes"
  | "summary"
  | "unavailable"
>;
export type EvidenceRecord = {
  id: string;
  revision: number;
  origin: "computed";
  kind: "analysis" | "chart";
  datasetId: string;
  status: "current" | "stale";
  reason: string;
  analysis: AnalysisEvidence | null;
  chart: ChartEvidence | null;
};
export type DatasetEvidence = Pick<
  DatasetProfile,
  | "id"
  | "source"
  | "rows"
  | "columnCount"
  | "missing"
  | "rowsWithMissing"
  | "duplicates"
  | "methodVersion"
  | "diagnostics"
> & {
  columns: Pick<
    DatasetProfile["columns"][number],
    "id" | "name" | "type" | "missing" | "identifier"
  >[];
  outliers: { columnId: string; count: number | null }[];
};
export type EvaluationInput = {
  schemaVersion: "1.0";
  mode: "research" | "demonstration";
  scenarioId: string | null;
  dataset: DatasetEvidence | null;
  claim: ResearchClaim;
  study: StudyAssertions;
  source: SourceAssertions;
  evidence: EvidenceRecord[];
};
export type FindingStatus =
  "consistent" | "concern" | "information" | "inconsistent" | "not-applicable";
export type RuleCategory =
  | "Traceability"
  | "Claim alignment"
  | "Statistical interpretation"
  | "Design and causality"
  | "Dataset suitability"
  | "Scope and prediction";
export type RuleDefinition = {
  id: string;
  version: "1.0";
  title: string;
  category: RuleCategory;
  trigger: string;
  requiredInputs: string[];
  explanation: string;
  limitation: string;
  investigate: string;
  module: string;
  methods: StatisticalMethod[];
  sources: { title: string; url: string }[];
};
export type EvidenceFinding = {
  ruleId: string;
  ruleVersion: "1.0";
  status: FindingStatus;
  observed: string;
  missing: string[];
  evidenceRefs: string[];
};
export type EvidenceEvaluation = {
  schemaVersion: "1.0";
  engineVersion: "1.0";
  input: EvaluationInput;
  findings: EvidenceFinding[];
  unresolved: string[];
  limitations: string[];
  reproducibility: { procedure: string; ruleVersions: { id: string; version: string }[] };
};
export type ReflectionResponses = {
  investigate: string;
  alternatives: string;
  revise: string;
};
