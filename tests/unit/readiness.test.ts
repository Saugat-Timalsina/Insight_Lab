import { describe, it, expect } from "vitest";
import { readinessDemonstration } from "@/lib/readiness/demonstration";
import { criteria, dimensions } from "@/lib/readiness/catalog";
import {
  assessReadiness,
  currentBinding,
  reviewCriterion,
  presentationPrompts,
  presentationScope,
} from "@/lib/readiness/engine";
import { readinessReport, readinessExport } from "@/lib/readiness/report";
import { evaluationKey } from "@/lib/evidence/session";
import type { ReadinessInput, Project } from "@/types/readiness";
const demo = () => readinessDemonstration();
const criterion = (i: ReadinessInput, id: string) =>
  assessReadiness(i).criteria.find((c) => c.definition.id === id)!;
const timestamp = "2026-12-10T17:00:00.000Z";
function ready() {
  const i = demo();
  for (const key of Object.keys(i.state.project) as (keyof Project)[]) {
    if (key !== "hypothesisUse")
      i.state.project[key] = "Student-entered review for testing";
  }
  i.state.project.hypothesisUse = "yes";
  for (const kind of [
    "decision",
    "alternative",
    "remaining-question",
    "conclusion",
  ] as const)
    i.state.journal.push({
      id: kind,
      kind,
      text: "Student-authored fixture",
      createdAt: timestamp,
      context: i.state.binding,
      refs: [i.state.binding!.analysisId],
      origin: "student-authored",
    });
  i.state.responses = presentationPrompts(i).map((q) => ({
    id: q.id,
    text: "Student response",
    scope: presentationScope(i),
    reviewed: true,
  }));
  return i;
}
describe("versioned educational criteria and independent assertions", () => {
  it("has eight dimensions and 24 distinct documented criteria with valid rule references", () => {
    expect(dimensions).toHaveLength(8);
    expect(criteria).toHaveLength(24);
    expect(new Set(criteria.map((c) => c.id)).size).toBe(24);
    const i = demo();
    for (const c of criteria) {
      expect(dimensions.some((d) => d.id === c.dimension)).toBe(true);
      for (const field of [
        c.version,
        c.purpose,
        c.applicability,
        c.required,
        c.next,
        c.module,
        c.limitation,
      ])
        expect(field.length).toBeGreaterThan(0);
      for (const id of c.ruleIds)
        expect(i.evaluations[0]!.result.findings.some((f) => f.ruleId === id)).toBe(true);
    }
    for (const d of dimensions)
      expect(criteria.filter((c) => c.dimension === d.id)).toHaveLength(3);
  });
  for (const c of criteria)
    it(`${c.id}: accepts contextual student review without suppressing computed concerns`, () => {
      const i = ready(),
        before = criterion(i, c.id);
      const r = reviewCriterion(
        i,
        c.id,
        "reviewed",
        "I inspected the required evidence; uncertainties remain.",
      );
      i.state.reviews = [r];
      const after = criterion(i, c.id);
      expect(after.review?.decision).toBe("reviewed");
      expect(after.staleReview).toBe(false);
      if (
        before.status === "Needs investigation" ||
        before.status === "Information required" ||
        before.status === "Not applicable"
      )
        expect(after.status).toBe(before.status);
      else expect(after.status).toBe("Student reviewed");
      expect(assessReadiness(i).unresolved).toEqual(assessReadiness(ready()).unresolved);
    });
  it("keeps unknown, not-started, available, reviewed and investigation states distinct", () => {
    const i = demo();
    expect(criterion(i, "RR-V2").status).toBe("Not started");
    i.state.project.chartReason = "My explanation";
    expect(criterion(i, "RR-V2").status).toBe("Evidence available");
    i.state.reviews = [
      reviewCriterion(i, "RR-V2", "reviewed", "Compared variables and labels"),
    ];
    expect(criterion(i, "RR-V2").status).toBe("Student reviewed");
    i.state.reviews = [
      reviewCriterion(i, "RR-V2", "investigate", "Need a different scale investigation"),
    ];
    expect(criterion(i, "RR-V2").status).toBe("Needs investigation");
    i.state.binding = null;
    expect(criterion(i, "RR-V2").status).toBe("Information required");
  });
  it("dataset criteria reference the actual profile identity alongside rule findings", () => {
    const i = demo();
    expect(criterion(i, "RR-D1").refs).toContain("readiness-demo-v1");
    expect(criterion(i, "RR-D3").refs).toEqual(
      expect.arrayContaining(["readiness-demo-v1", "EC-23"]),
    );
  });
  it("does not allow arbitrary not-applicable decisions", () => {
    const i = demo();
    expect(criterion(i, "RR-Q3").status).toBe("Not applicable");
    expect(() =>
      reviewCriterion(i, "RR-D1", "not-applicable", "I want to skip data"),
    ).toThrow();
    expect(
      reviewCriterion(i, "RR-Q3", "not-applicable", "Exploratory inquiry").decision,
    ).toBe("not-applicable");
    i.state.project.hypothesisUse = "unknown";
    expect(criterion(i, "RR-Q3").applicability).toBe("unknown");
    i.state.project.hypothesisUse = "yes";
    expect(criterion(i, "RR-Q3").status).toBe("Not started");
  });
  it("applies descriptive and sample-only routes only with structured support", () => {
    const i = demo();
    expect(criterion(i, "RR-E3").status).toBe("Not applicable");
    i.evidence.claim.scope = "population";
    expect(criterion(i, "RR-E3").status).toBe("Information required");
    i.evidence.evidence[0]!.analysis!.method = "descriptive";
    expect(criterion(i, "RR-S3").applicability).toBe("not-applicable");
    i.evidence.evidence[0]!.status = "stale";
    expect(criterion(i, "RR-S3").applicability).toBe("unknown");
  });
  it("requires evidence-linked current student conclusions, never a generated one", () => {
    const i = demo();
    expect(criterion(i, "RR-C3").status).toBe("Not started");
    expect(i.state.journal).toEqual([]);
    expect(i.state.responses).toEqual([]);
  });
  it("validates review identifiers and bounded required notes", () => {
    const i = demo();
    for (const [id, note] of [
      ["missing", "reason"],
      ["RR-Q1", ""],
      ["RR-Q1", "a".repeat(1001)],
    ])
      expect(() => reviewCriterion(i, id!, "reviewed", note!)).toThrow();
  });
});
describe("reference integrity and stale propagation", () => {
  for (const field of [
    "question",
    "statement",
    "population",
    "method",
    "variables",
  ] as const)
    it(`claim ${field} changes invalidate actual evaluation`, () => {
      const i = ready();
      const r = reviewCriterion(i, "RR-E1", "reviewed", "Reviewed original context");
      i.state.reviews = [r];
      if (field === "method") i.evidence.claim.method = "spearman";
      else if (field === "variables") i.evidence.claim.variables = ["c1"];
      else i.evidence.claim[field] += " revised";
      expect(assessReadiness(i).trace.find((t) => t.kind === "evaluation")?.status).toBe(
        "stale",
      );
      expect(criterion(i, "RR-E1").staleReview).toBe(true);
      expect(criterion(i, "RR-E1").status).toBe("Information required");
    });
  it("never transfers a conclusion or review to a replacement dataset/question", () => {
    const i = ready();
    i.state.reviews = [reviewCriterion(i, "RR-Q1", "reviewed", "Original question")];
    i.evidence.dataset!.id = "replacement";
    expect(assessReadiness(i).contextCurrent).toBe(false);
    expect(criterion(i, "RR-C3").status).toBe("Information required");
    expect(i.state.journal).toHaveLength(4);
    expect(i.state.journal[3]!.context?.datasetId).toBe("readiness-demo-v1");
  });
  for (const kind of ["analysis", "chart"] as const)
    it(`marks ${kind} supersession and eviction explicitly`, () => {
      const i = ready(),
        r = i.evidence.evidence.find((r) => r.kind === kind)!;
      r.status = "stale";
      r.reason = "Changed configuration";
      expect(assessReadiness(i).trace.find((t) => t.kind === kind)?.status).toBe("stale");
      expect(assessReadiness(i).trace.find((t) => t.kind === "evaluation")?.status).toBe(
        "stale",
      );
      i.evidence.evidence = i.evidence.evidence.filter((v) => v !== r);
      expect(assessReadiness(i).trace.find((t) => t.kind === kind)?.status).toBe(
        "missing",
      );
    });
  it("does not silently follow selected newer output revisions", () => {
    const i = demo();
    const r = structuredClone(i.evidence.evidence[0]!);
    r.id = "new-analysis";
    r.revision = 5;
    i.evidence.evidence.push(r);
    i.evidence.claim.analysisId = r.id;
    expect(assessReadiness(i).trace.find((t) => t.kind === "analysis")?.status).toBe(
      "stale",
    );
    expect(i.state.binding!.analysisId).toBe("demo-analysis-1");
  });
  it("retains stale evaluation without showing its findings as current gaps", () => {
    const i = demo();
    const before = assessReadiness(i);
    expect(before.unresolved.length).toBeGreaterThan(0);
    i.evidence.source.description += " modified";
    const a = assessReadiness(i);
    expect(a.unresolved).toEqual([]);
    expect(a.trace.find((t) => t.kind === "evaluation")?.status).toBe("stale");
    expect(readinessReport(i, timestamp).computed.evaluation?.status).toBe("stale");
  });
  it("handles missing/evicted evaluations without rerunning any evidence rules", () => {
    const i = demo();
    i.evaluations = [];
    expect(currentBinding(i).evaluationId).toBe("");
    expect(assessReadiness(i).trace.find((t) => t.kind === "evaluation")?.status).toBe(
      "missing",
    );
    expect(assessReadiness(i).actions[0]?.stage).toBe(0);
  });
  it("distinguishes unavailable computation from zero", () => {
    const i = demo();
    i.evidence.evidence[0]!.analysis!.unavailable = "Insufficient usable values";
    expect(assessReadiness(i).trace.find((t) => t.kind === "analysis")?.status).toBe(
      "unavailable",
    );
    expect(criterion(i, "RR-S1").status).toBe("Information required");
  });
  it("reuses actual contradictory/information findings instead of inventing methodological rules", () => {
    const i = demo();
    const findings = i.evaluations[0]!.result.findings;
    findings.find((f) => f.ruleId === "EC-07")!.status = "inconsistent";
    findings.find((f) => f.ruleId === "EC-07")!.observed =
      "Independent fixture: direction conflicts";
    expect(criterion(i, "RR-E2").status).toBe("Needs investigation");
    expect(criterion(i, "RR-E2").observation).toContain("direction conflicts");
    findings.find((f) => f.ruleId === "EC-07")!.status = "information";
    expect(criterion(i, "RR-E2").status).toBe("Information required");
  });
  it("action stages are workflow dependencies, preserve evidence and require judgment", () => {
    const i = demo(),
      a = assessReadiness(i);
    for (let n = 1; n < a.actions.length; n++)
      expect(a.actions[n]!.stage).toBeGreaterThanOrEqual(a.actions[n - 1]!.stage);
    for (const action of a.actions) {
      expect(action.investigation).toBeTruthy();
      expect(action.module.startsWith("/")).toBe(true);
      expect(action.judgment).toMatch(/Student/);
    }
    expect(JSON.stringify(a)).not.toMatch(/credibilityScore|acceptanceProbability/);
  });
  it("missing prerequisites precede downstream interpretation even when those criteria are also blocked", () => {
    const i = demo();
    i.state.binding = null;
    const actions = assessReadiness(i).actions;
    expect(actions.slice(0, 5).map((a) => a.criterionId)).toEqual([
      "RR-Q1",
      "RR-D1",
      "RR-V1",
      "RR-S1",
      "RR-E1",
    ]);
    expect(actions.findIndex((a) => a.criterionId === "RR-S1")).toBeLessThan(
      actions.findIndex((a) => a.criterionId === "RR-E2"),
    );
  });
  it("presentation questions use actual method/scope/findings and invalidate prior responses", () => {
    const i = ready();
    expect(presentationPrompts(i).some((p) => p.question.includes("pearson"))).toBe(true);
    expect(presentationPrompts(i).some((p) => p.id === "unresolved")).toBe(true);
    expect(criterion(i, "RR-C2").status).toBe("Evidence available");
    i.evidence.claim.question += " changed";
    expect(i.state.responses.every((r) => r.scope !== presentationScope(i))).toBe(true);
  });
  it("evaluation identity ignores unrelated registry entries, not selected revision state", () => {
    const i = demo(),
      key = evaluationKey(i.evidence);
    i.evidence.evidence.push({
      ...structuredClone(i.evidence.evidence[0]!),
      id: "unselected-old",
      status: "stale",
    });
    expect(evaluationKey(i.evidence)).toBe(key);
    i.evidence.evidence[0]!.reason = "superseded";
    expect(evaluationKey(i.evidence)).not.toBe(key);
  });
});
describe("complete demonstration and summary-only exports", () => {
  it("computes the original 36-row fixture with one missing temperature and retains unresolved questions", () => {
    const i = demo(),
      a = i.evidence.evidence[0]!.analysis!;
    expect(i.evidence.dataset!.rows).toBe(36);
    expect(i.evidence.dataset!.missing).toBe(1);
    expect(a.counts.included).toBe(35);
    expect(a.counts.missing).toBe(1);
    expect(i.evidence.dataset!.duplicates).toBe(17);
    expect(a.measures.find((m) => m.id === "r")?.value.available).toBe(true);
    // Independently calculated with rational centered sums: XX=3666/35, YY=8754/175, XY=-2196/35.
    const r = a.measures.find((m) => m.id === "r")!.value;
    expect(r.available && r.value).toBeCloseTo(-0.8667978720876285, 12);
    expect(i.evidence.evidence[1]!.chart!.counts.eligible).toBe(35);
    expect(i.evaluations[0]!.result.findings).toHaveLength(30);
    expect(assessReadiness(i).unresolved.length).toBeGreaterThan(0);
  });
  it("creates independent copies with no accepted project mutation", () => {
    const a = demo(),
      b = demo();
    a.state.project.title = "changed";
    a.evidence.claim.question = "changed";
    expect(b.state.project.title).not.toBe("changed");
    expect(b.evidence.claim.question).not.toBe("changed");
  });
  for (const format of ["json", "csv", "text", "manifest"] as const)
    it(`${format} contains versions/traceability but no individual rows or unsafe filenames`, () => {
      const i = ready();
      i.state.project.title = '=HYPERLINK("https://example.invalid")';
      const file = readinessExport(i, format, timestamp);
      expect(file.filename).toMatch(/^insightlab-synthetic-readiness[-.\w]+$/);
      expect(file.text).toContain(timestamp);
      expect(file.text).not.toContain("includedRows");
      expect(file.text).not.toContain("excludedRows");
      expect(file.text).not.toContain("original-synthetic-shade.csv");
      expect(file.text).not.toContain('"plot"');
      expect(file.text).not.toContain('"table"');
      if (format === "csv") expect(file.text).toContain("'=HYPERLINK");
    });
  it("report retains current and historical learner content with origin/status and strips internal scope keys", () => {
    const i = ready();
    i.state.reviews = [reviewCriterion(i, "RR-V2", "reviewed", "Student note")];
    const report = readinessReport(i, timestamp);
    expect(report.assessment.criteria).toHaveLength(24);
    expect(report.project.origin).toBe("student-assertion");
    expect(report.reflections.journal[0]!.origin).toBe("student-authored");
    expect(report.presentation.responses.length).toBeGreaterThan(0);
    expect(report.manifest.requiredToRepeat.join(" ")).toContain(
      "Original authorized CSV",
    );
    expect(report.computed.outputs[0]!.analysis!.counts.included).toBe(35);
    expect(report.computed.outputs[0]!.analysis!.intervals.length).toBeGreaterThan(0);
    expect(report.computed.evaluation!.findings).toHaveLength(30);
    expect(JSON.stringify(report)).not.toContain('"scope":"[');
    expect(JSON.stringify(report)).not.toContain('"key"');
  });
  it("rejects malformed timestamps and unknown formats", () => {
    expect(() => readinessReport(demo(), "bad")).toThrow();
    expect(() => readinessExport(demo(), "bad" as "csv", timestamp)).toThrow();
  });
});
