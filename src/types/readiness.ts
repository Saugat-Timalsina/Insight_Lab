import type {
  EvaluationInput,
  EvidenceEvaluation,
  ReflectionResponses,
} from "./evidence";
export const READINESS_VERSION = "1.0" as const;
export const CHECKLIST_VERSION = "1.0" as const;
export type EvaluationRecord = { id: string; key: string; result: EvidenceEvaluation };
export type ContextBinding = {
  datasetId: string;
  question: string;
  analysisId: string;
  chartId: string;
  evaluationId: string;
};
export type Project = {
  title: string;
  objectives: string;
  hypothesis: string;
  hypothesisUse: "unknown" | "yes" | "no";
  context: string;
  limitations: string;
  reflection: string;
  dataReview: string;
  chartReason: string;
  chartReview: string;
  methodReason: string;
  ethics: string;
  reproduction: string;
  communication: string;
};
export type ReviewDecision = {
  criterionId: string;
  version: "1.0";
  scope: string;
  decision: "reviewed" | "investigate" | "not-applicable";
  note: string;
};
export type JournalKind =
  | "decision"
  | "method"
  | "data-quality"
  | "alternative"
  | "limitation"
  | "question-change"
  | "mentor-feedback"
  | "remaining-question"
  | "conclusion";
export type JournalEntry = {
  id: string;
  kind: JournalKind;
  text: string;
  createdAt: string;
  context: ContextBinding | null;
  refs: string[];
  origin: "student-authored";
};
export type PresentationResponse = {
  id: string;
  text: string;
  scope: string;
  reviewed: boolean;
};
export type ReadinessState = {
  schemaVersion: "1.0";
  project: Project;
  binding: ContextBinding | null;
  reviews: ReviewDecision[];
  journal: JournalEntry[];
  responses: PresentationResponse[];
  sequence: number;
};
export type ReadinessInput = {
  state: ReadinessState;
  evidence: EvaluationInput;
  evaluations: EvaluationRecord[];
  evidenceReflection: ReflectionResponses;
  mode: "research" | "demonstration";
};
export type ReviewStatus =
  | "Not started"
  | "Information required"
  | "Evidence available"
  | "Student reviewed"
  | "Needs investigation"
  | "Not applicable";
export type Dimension =
  | "question"
  | "data"
  | "visualization"
  | "method"
  | "evidence"
  | "bias"
  | "reproducibility"
  | "communication";
export type Dependency =
  | "project"
  | "question"
  | "dataset"
  | "chart"
  | "analysis"
  | "evaluation"
  | "journal"
  | "responses";
export type Criterion = {
  id: string;
  version: "1.0";
  dimension: Dimension;
  title: string;
  purpose: string;
  applicability: string;
  required: string;
  next: string;
  module: string;
  limitation: string;
  dependencies: Dependency[];
  stage: number;
  ruleIds: string[];
};
export type CriterionAssessment = {
  definition: Criterion;
  status: ReviewStatus;
  applicability: "applicable" | "unknown" | "not-applicable";
  observation: string;
  refs: string[];
  scope: string;
  review: ReviewDecision | null;
  staleReview: boolean;
  blockers: string[];
  findings: EvidenceEvaluation["findings"];
};
export type TraceState = "current" | "missing" | "stale" | "unavailable";
export type ReadinessAssessment = {
  schemaVersion: "1.0";
  checklistVersion: "1.0";
  mode: ReadinessInput["mode"];
  contextCurrent: boolean;
  trace: {
    kind: "context" | "chart" | "analysis" | "evaluation";
    id: string;
    status: TraceState;
    reason: string;
  }[];
  criteria: CriterionAssessment[];
  unresolved: EvidenceEvaluation["findings"];
  actions: {
    criterionId: string;
    stage: number;
    attention: string;
    why: string;
    refs: string[];
    investigation: string;
    module: string;
    judgment: "Student" | "Student and educator";
  }[];
};
