"use client";
import { createContext, useContext, useState, useCallback } from "react";
import type { AnalysisResult } from "@/types/analysis";
import type { ChartModel } from "@/types/visualization";
import type {
  EvidenceRecord,
  ResearchClaim,
  StudyAssertions,
  SourceAssertions,
  ReflectionResponses,
  EvidenceEvaluation,
} from "@/types/evidence";
import {
  datasetEvidence,
  analysisEvidence,
  chartEvidence,
  invalidateEvidence,
  registerEvidence,
} from "@/lib/evidence/registry";
import {
  emptyClaim,
  emptyStudy,
  emptySource,
  emptyReflection,
} from "@/lib/evidence/defaults";
import { useDataset } from "@/features/dataset/session-provider";
import type { EvaluationRecord } from "@/types/readiness";
import { evaluationKey, researchInput } from "@/lib/evidence/session";
type Draft = {
  claim: ResearchClaim;
  study: StudyAssertions;
  source: SourceAssertions;
  reflection: ReflectionResponses;
};
type Store = {
  datasetId: string | null;
  sequence: number;
  records: EvidenceRecord[];
  evaluations: EvaluationRecord[];
  draft: Draft;
};
const empty = (datasetId: string | null): Store => ({
  datasetId,
  sequence: 0,
  records: [],
  evaluations: [],
  draft: {
    claim: emptyClaim(),
    study: emptyStudy(),
    source: emptySource(),
    reflection: emptyReflection(),
  },
});
type Session = {
  records: EvidenceRecord[];
  evaluations: EvaluationRecord[];
  draft: Draft;
  setDraft: (draft: Draft) => void;
  reset: () => void;
  publishEvaluation: (result: EvidenceEvaluation) => void;
  publishAnalysis: (r: AnalysisResult) => void;
  publishChart: (r: ChartModel) => void;
  invalidate: (kind: EvidenceRecord["kind"], reason: string) => void;
};
const Context = createContext<Session | null>(null);
export function EvidenceProvider({ children }: { children: React.ReactNode }) {
  const { dataset } = useDataset(),
    did = dataset?.id ?? null;
  const [store, setStore] = useState(() => empty(did));
  // Clear releases all claim/output references. Replacement preserves explicit old bindings as stale.
  if (store.datasetId !== did)
    setStore(
      did
        ? {
            ...store,
            datasetId: did,
            draft: store.datasetId
              ? {
                  ...store.draft,
                  claim: { ...store.draft.claim, meaningConfirmed: false },
                  study: emptyStudy(),
                  source: emptySource(),
                }
              : store.draft,
            records: store.records.map((r) => ({
              ...r,
              status: "stale",
              reason: "The accepted dataset was replaced.",
            })),
          }
        : empty(null),
    );
  const publishEvaluation = useCallback(
    (result: EvidenceEvaluation) => {
      if (result.input.mode !== "research" || result.input.dataset?.id !== did) return;
      const key = evaluationKey(result.input);
      setStore((s) => {
        if (
          s.datasetId !== did ||
          key !==
            evaluationKey(
              researchInput(
                dataset ? datasetEvidence(dataset) : null,
                s.draft,
                s.records,
              ),
            )
        )
          return s;
        const revision = s.sequence + 1;
        return {
          ...s,
          sequence: revision,
          evaluations: [
            ...s.evaluations,
            { id: "evaluation-" + revision, key, result: structuredClone(result) },
          ].slice(-4),
        };
      });
    },
    [did, dataset],
  );
  const publishAnalysis = useCallback(
    (r: AnalysisResult) => {
      if (r.provenance.datasetId !== did) return;
      const snapshot = analysisEvidence(r);
      setStore((s) => {
        if (s.datasetId !== did) return s;
        const revision = s.sequence + 1;
        return {
          ...s,
          sequence: revision,
          records: registerEvidence(s.records, {
            id: "analysis-" + revision,
            revision,
            origin: "computed",
            kind: "analysis",
            datasetId: r.provenance.datasetId,
            status: "current",
            reason: "Applied Statistics Lab result.",
            analysis: snapshot,
            chart: null,
          }),
        };
      });
    },
    [did],
  );
  const publishChart = useCallback(
    (r: ChartModel) => {
      if (r.datasetId !== did) return;
      const snapshot = chartEvidence(r);
      setStore((s) => {
        if (s.datasetId !== did) return s;
        const revision = s.sequence + 1;
        return {
          ...s,
          sequence: revision,
          records: registerEvidence(s.records, {
            id: "chart-" + revision,
            revision,
            origin: "computed",
            kind: "chart",
            datasetId: r.datasetId,
            status: "current",
            reason: "Applied Visualization Studio result.",
            analysis: null,
            chart: snapshot,
          }),
        };
      });
    },
    [did],
  );
  const invalidate = useCallback(
    (kind: EvidenceRecord["kind"], reason: string) =>
      setStore((s) => ({ ...s, records: invalidateEvidence(s.records, kind, reason) })),
    [],
  );
  const setDraft = useCallback((draft: Draft) => setStore((s) => ({ ...s, draft })), []),
    reset = useCallback(
      () => setStore((s) => ({ ...s, draft: empty(s.datasetId).draft })),
      [],
    );
  return (
    <Context.Provider
      value={{
        records: store.records,
        evaluations: store.evaluations,
        publishEvaluation,
        draft: store.draft,
        setDraft,
        reset,
        publishAnalysis,
        publishChart,
        invalidate,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useEvidenceSession() {
  const session = useContext(Context);
  if (!session) throw new Error("Evidence session is missing.");
  return session;
}
