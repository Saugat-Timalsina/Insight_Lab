import type {
  DatasetEvidence,
  EvaluationInput,
  EvidenceRecord,
  ResearchClaim,
  StudyAssertions,
  SourceAssertions,
} from "@/types/evidence";
export function researchInput(
  dataset: DatasetEvidence | null,
  draft: { claim: ResearchClaim; study: StudyAssertions; source: SourceAssertions },
  records: EvidenceRecord[],
): EvaluationInput {
  return {
    schemaVersion: "1.0",
    mode: "research",
    scenarioId: null,
    dataset,
    claim: draft.claim,
    study: draft.study,
    source: draft.source,
    evidence: records.filter(
      (r) => r.id === draft.claim.analysisId || r.id === draft.claim.chartId,
    ),
  };
}
// Exact structured equality, kept only in memory. Reflections do not change computed findings.
export function evaluationKey(input: EvaluationInput): string {
  return JSON.stringify([
    input.mode,
    input.scenarioId,
    input.dataset ? [input.dataset.id, input.dataset.methodVersion] : null,
    input.claim,
    input.study,
    input.source,
    input.evidence
      .filter((r) => r.id === input.claim.analysisId || r.id === input.claim.chartId)
      .map((r) => [r.id, r.revision, r.datasetId, r.status, r.reason]),
  ]);
}

// Keep generalization applicability consistent even when category and scope contradict.
export const claimGeneralizes = (claim: Pick<ResearchClaim, "category" | "scope">) =>
  claim.scope !== "sample" || claim.category === "population";
