import type {
  ReadinessInput,
  ReadinessAssessment,
  Criterion,
  CriterionAssessment,
  ContextBinding,
  ReviewDecision,
} from "@/types/readiness";
import { criteria } from "./catalog";
import { evaluationKey, claimGeneralizes } from "@/lib/evidence/session";
export const sameContext = (a: ContextBinding | null, b: ContextBinding | null) =>
  !!a && !!b && a.datasetId === b.datasetId && a.question === b.question;
export function currentBinding(i: ReadinessInput): ContextBinding {
  const e = i.evidence;
  const found = i.evaluations.findLast((v) => v.key === evaluationKey(e));
  return {
    datasetId: e.dataset?.id ?? "",
    question: e.claim.question,
    analysisId: e.claim.analysisId,
    chartId: e.claim.chartId,
    evaluationId: found?.id ?? "",
  };
}
export function presentationScope(i: ReadinessInput) {
  return JSON.stringify([
    currentBinding(i),
    i.state.binding,
    i.evidence.claim,
    i.evidence.study,
    i.evidence.source,
    i.evidence.evidence.map((r) => [r.id, r.revision, r.status]),
    i.state.project.objectives,
    i.state.project.limitations,
  ]);
}
export function presentationPrompts(i: ReadinessInput) {
  const b = currentBinding(i),
    a = i.evidence.evidence.find((r) => r.id === b.analysisId)?.analysis;
  const evaluation = i.evaluations.find((v) => v.id === i.state.binding?.evaluationId);
  const findings =
    evaluation?.key === evaluationKey(i.evidence)
      ? evaluation.result.findings.filter((f) =>
          ["concern", "information", "inconsistent"].includes(f.status),
        )
      : [];
  return [
    {
      id: "why",
      question: "Why is your research question important?",
      refs: [] as string[],
    },
    {
      id: "source",
      question: "Why this dataset, and how were its observations collected?",
      refs: [i.evidence.dataset?.id ?? "unknown-dataset"],
    },
    {
      id: "method",
      question: `Why is ${a?.method ?? "your selected method"} appropriate for your question and study design?`,
      refs: [b.analysisId].filter(Boolean),
    },
    ...(a?.method && a.method !== "descriptive"
      ? [
          {
            id: "assumptions",
            question:
              "Which assumptions underlie the reported inference, and which remain uncertain?",
            refs: [b.analysisId],
          },
        ]
      : []),
    {
      id: "support",
      question:
        "What does the linked evidence support, and what does it leave unresolved?",
      refs: [b.evaluationId].filter(Boolean),
    },
    {
      id: "alternatives",
      question: "What alternative explanations could account for the observed pattern?",
      refs: [b.evaluationId].filter(Boolean),
    },
    ...(claimGeneralizes(i.evidence.claim)
      ? [
          {
            id: "scope",
            question: "What justifies applying these results beyond the included sample?",
            refs: [b.evaluationId].filter(Boolean),
          },
        ]
      : []),
    {
      id: "limits",
      question: "What are the main limitations and who or what might be missing?",
      refs: [b.datasetId].filter(Boolean),
    },
    {
      id: "reproduce",
      question:
        "What original data, settings and permissions would another researcher need to repeat the computation?",
      refs: [b.analysisId, b.chartId].filter(Boolean),
    },
    ...(findings.length
      ? [
          {
            id: "unresolved",
            question: `How will you investigate the linked evaluation’s ${findings.length} unresolved findings?`,
            refs: findings.map((f) => f.ruleId),
          },
        ]
      : []),
  ];
}
function currentEntries(i: ReadinessInput) {
  const b = currentBinding(i),
    ids = [b.datasetId, b.analysisId, b.chartId, b.evaluationId];
  return i.state.journal.filter(
    (j) => sameContext(j.context, b) && j.refs.every((r) => ids.includes(r)),
  );
}
function availability(c: Criterion, i: ReadinessInput): boolean {
  const p = i.state.project,
    e = i.evidence,
    j = currentEntries(i);
  const has = (...v: string[]) => v.every((s) => !!s.trim());
  switch (c.id) {
    case "RR-Q1":
      return has(e.claim.question);
    case "RR-Q2":
      return has(p.objectives, e.claim.population);
    case "RR-Q3":
      return p.hypothesisUse === "yes" && has(p.hypothesis);
    case "RR-D1":
      return !!e.dataset;
    case "RR-D2":
      return has(
        e.source.description,
        e.source.samplePopulation,
        e.source.timeCoverage,
        e.source.geography,
        e.source.definitions,
      );
    case "RR-D3":
      return !!e.dataset && has(p.dataReview);
    case "RR-V1":
    case "RR-S1":
    case "RR-E1":
    case "RR-E2":
    case "RR-E3":
    case "RR-S3":
      return true;
    case "RR-V2":
      return has(p.chartReason);
    case "RR-V3":
      return has(p.chartReview);
    case "RR-S2":
      return has(p.methodReason) && e.study.study !== "unknown";
    case "RR-B1":
      return j.some((v) => v.kind === "alternative");
    case "RR-B2":
      return has(p.limitations);
    case "RR-B3":
      return has(p.ethics);
    case "RR-R1":
      return has(p.reproduction);
    case "RR-R2":
      return j.some((v) =>
        ["decision", "method", "data-quality", "question-change"].includes(v.kind),
      );
    case "RR-R3":
      return j.some((v) => v.kind === "remaining-question");
    case "RR-C1":
      return has(p.communication);
    case "RR-C2": {
      const scope = presentationScope(i);
      return presentationPrompts(i).every((q) =>
        i.state.responses.some(
          (r) => r.id === q.id && r.scope === scope && r.reviewed && has(r.text),
        ),
      );
    }
    case "RR-C3":
      return j.some((v) => v.kind === "conclusion");
    default:
      return false;
  }
}
function applicability(
  c: Criterion,
  i: ReadinessInput,
): CriterionAssessment["applicability"] {
  if (c.id === "RR-Q3")
    return i.state.project.hypothesisUse === "unknown"
      ? "unknown"
      : i.state.project.hypothesisUse === "no"
        ? "not-applicable"
        : "applicable";
  if (c.id === "RR-S3") {
    const a = i.evidence.evidence.find((r) => r.id === i.state.binding?.analysisId);
    return !a || a.status !== "current"
      ? "unknown"
      : a.analysis?.method === "descriptive"
        ? "not-applicable"
        : "applicable";
  }
  if (c.id === "RR-E3")
    return claimGeneralizes(i.evidence.claim) ? "applicable" : "not-applicable";
  return "applicable";
}
export function criterionScope(
  c: Criterion,
  i: ReadinessInput,
  trace: ReadinessAssessment["trace"],
): string {
  const d = c.dependencies,
    e = i.evidence;
  return JSON.stringify([
    c.id,
    c.version,
    i.state.binding,
    e.claim.question,
    d.includes("project") ? i.state.project : null,
    d.includes("dataset") ? e.dataset : null,
    d.includes("chart")
      ? e.evidence
          .filter((r) => r.kind === "chart")
          .map((r) => [r.id, r.revision, r.status, r.reason])
      : null,
    d.includes("analysis")
      ? e.evidence
          .filter((r) => r.kind === "analysis")
          .map((r) => [r.id, r.revision, r.status, r.reason])
      : null,
    d.includes("evaluation") ? [evaluationKey(e), i.state.binding?.evaluationId] : null,
    d.includes("journal") ? i.state.journal : null,
    d.includes("responses") ? i.state.responses : null,
    trace.filter((t) => t.kind === "context" || d.some((dep) => dep === t.kind)),
  ]);
}
export function assessReadiness(i: ReadinessInput): ReadinessAssessment {
  const b = i.state.binding,
    now = currentBinding(i),
    e = i.evidence;
  const contextCurrent = !!e.dataset && !!e.claim.question.trim() && sameContext(b, now);
  const trace: ReadinessAssessment["trace"] = [
    {
      kind: "context",
      id: b?.datasetId ?? "",
      status: contextCurrent ? "current" : b ? "stale" : "missing",
      reason: contextCurrent
        ? "Project explicitly linked to this dataset identity and exact question."
        : "Bind the project to the accepted dataset and current question. Existing assertions and journal context are not silently transferred.",
    },
  ];
  for (const kind of ["chart", "analysis"] as const) {
    const id = b?.[kind === "chart" ? "chartId" : "analysisId"] ?? "",
      r = e.evidence.find((r) => r.id === id && r.kind === kind);
    const status =
      !id || !r
        ? "missing"
        : !contextCurrent ||
            r.datasetId !== e.dataset?.id ||
            r.status !== "current" ||
            id !== now[kind === "chart" ? "chartId" : "analysisId"]
          ? "stale"
          : r.analysis?.unavailable || r.chart?.unavailable
            ? "unavailable"
            : "current";
    trace.push({
      kind,
      id,
      status,
      reason:
        status === "current"
          ? `Explicit ${kind} revision ${r!.revision}; matches current claim binding.`
          : !r
            ? "No linked revision is available. It may be unselected or evicted."
            : status === "unavailable"
              ? (r.analysis?.unavailable ?? r.chart?.unavailable ?? "Unavailable result.")
              : r.status === "stale"
                ? r.reason
                : "Project context or selected claim binding changed; explicitly reassess and relink.",
    });
  }
  const selected = i.evaluations.find((v) => v.id === b?.evaluationId),
    validEvaluation =
      contextCurrent &&
      !!selected &&
      selected.key === evaluationKey(e) &&
      trace
        .filter((t) => t.kind === "analysis" || (t.kind === "chart" && !!e.claim.chartId))
        .every((t) => t.status === "current");
  trace.push({
    kind: "evaluation",
    id: b?.evaluationId ?? "",
    status: !selected ? "missing" : validEvaluation ? "current" : "stale",
    reason: validEvaluation
      ? "Actual applied evaluation matches the current structured inputs and output revisions."
      : "Evaluate the current structured claim in Evidence Checker, then explicitly link its evaluation. Historical findings are not current evidence.",
  });
  const unresolved = validEvaluation
    ? selected!.result.findings.filter((f) =>
        ["concern", "information", "inconsistent"].includes(f.status),
      )
    : [];
  const assessed = criteria.map((definition): CriterionAssessment => {
    const app = applicability(definition, i),
      scope = criterionScope(definition, i, trace),
      review = i.state.reviews.find((r) => r.criterionId === definition.id) ?? null,
      staleReview =
        !!review && (review.scope !== scope || review.version !== definition.version);
    const deps = definition.dependencies;
    const blockers = trace
      .filter(
        (t) =>
          (t.kind === "context" || deps.some((d) => d === t.kind)) &&
          t.status !== "current",
      )
      .map((t) => `${t.kind}: ${t.status}. ${t.reason}`);
    const findings = validEvaluation
      ? selected!.result.findings.filter((f) => definition.ruleIds.includes(f.ruleId))
      : [];
    const concern = findings.some((f) => ["concern", "inconsistent"].includes(f.status));
    const missing = findings.some((f) => f.status === "information");
    const available = availability(definition, i);
    let status: CriterionAssessment["status"];
    if (
      app === "not-applicable" &&
      contextCurrent &&
      !(
        definition.id === "RR-S3" &&
        trace.find((t) => t.kind === "analysis")?.status !== "current"
      )
    )
      status = "Not applicable";
    else if (blockers.length || app === "unknown" || missing)
      status = "Information required";
    else if (concern) status = "Needs investigation";
    else if (!available)
      status =
        review && !staleReview && review.decision === "investigate"
          ? "Needs investigation"
          : "Not started";
    else if (review && !staleReview && review.decision === "investigate")
      status = "Needs investigation";
    else if (review && !staleReview && review.decision === "reviewed")
      status = "Student reviewed";
    else status = "Evidence available";
    // Learner review never removes unresolved rule findings or missing prerequisites.
    const observation =
      app === "not-applicable"
        ? "Structured applicability indicates this criterion is not applicable; the reason and student review remain visible."
        : blockers.length
          ? blockers.join(" ")
          : !available
            ? `Required information or reflection is absent: ${definition.required}`
            : findings.length
              ? findings.map((f) => `${f.ruleId} (${f.status}): ${f.observed}`).join(" ")
              : "Required structured information or computed output is available; its adequacy needs student judgment.";
    return {
      definition,
      status,
      applicability: app,
      observation,
      refs: [
        ...(deps.includes("dataset") && e.dataset ? [e.dataset.id] : []),
        ...trace.filter((t) => deps.some((d) => d === t.kind) && t.id).map((t) => t.id),
        ...findings.map((f) => f.ruleId),
      ],
      scope,
      review,
      staleReview,
      blockers,
      findings,
    };
  });
  const actions = assessed
    .filter((c) => !["Student reviewed", "Not applicable"].includes(c.status))
    .map((c) => ({
      criterionId: c.definition.id,
      stage:
        c.blockers.length &&
        ["RR-Q1", "RR-D1", "RR-V1", "RR-S1", "RR-E1"].includes(c.definition.id)
          ? 0
          : c.definition.stage,
      attention: c.definition.title,
      why: c.observation,
      refs: c.refs,
      investigation: c.definition.next,
      module: c.definition.module,
      judgment:
        c.status === "Needs investigation" || c.definition.dimension === "bias"
          ? ("Student and educator" as const)
          : ("Student" as const),
    }))
    .sort(
      (a, b) =>
        a.stage - b.stage ||
        criteria.findIndex((c) => c.id === a.criterionId) -
          criteria.findIndex((c) => c.id === b.criterionId),
    );
  return {
    schemaVersion: "1.0",
    checklistVersion: "1.0",
    mode: i.mode,
    contextCurrent,
    trace,
    criteria: assessed,
    unresolved,
    actions,
  };
}
export function reviewCriterion(
  i: ReadinessInput,
  id: string,
  decision: ReviewDecision["decision"],
  note: string,
): ReviewDecision {
  const c = assessReadiness(i).criteria.find((c) => c.definition.id === id);
  if (!c || !note.trim() || note.length > 1000)
    throw new Error(
      "Choose a known criterion and write a review reason (up to 1,000 characters).",
    );
  if (decision === "not-applicable" && c.applicability !== "not-applicable")
    throw new Error(
      "Not-applicable is only available when structured applicability supports it.",
    );
  return { criterionId: id, version: "1.0", scope: c.scope, decision, note };
}
