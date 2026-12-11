import { test, expect } from "vitest";
import { parseCsv } from "@/lib/csv/parse";
import { profileTable } from "@/lib/profiling/profile";
import { defaultAnalysis } from "@/content/statistical-methods";
import { prepareAnalysisInput } from "@/lib/analysis/input";
import { analyze } from "@/lib/analysis/engine";
import { demonstration } from "@/lib/evidence/scenarios";
import { readinessDemonstration } from "@/lib/readiness/demonstration";
import { evaluateEvidence } from "@/lib/evidence/engine";
import {
  assessReadiness,
  presentationPrompts,
  reviewCriterion,
} from "@/lib/readiness/engine";
import { evaluationKey, claimGeneralizes } from "@/lib/evidence/session";
for (const confirmed of [false, true])
  test(`A8-04: optional interval cannot suppress tiny-scale descriptions, design ${confirmed}`, () => {
    const data = profileTable(parseCsv("x\n1e-120\n2e-120\n3e-120\n4e-120"), {
        id: "audit-tiny",
        name: "synthetic.csv",
        source: { kind: "local" },
        parseMs: 0,
      }),
      before = JSON.stringify(data.table);
    const c = defaultAnalysis(data.profile);
    c.method = "descriptive";
    c.x = "c0";
    if (confirmed)
      Object.assign(c.design, {
        study: "observational",
        units: "independent",
        measurement: true,
        distribution: true,
      });
    const r = analyze(prepareAnalysisInput(data, c)).result,
      mean = r.measures.find((m) => m.id === "mean")!.value;
    expect(r.unavailable).toBeNull();
    expect(mean.available && mean.value / 2.5e-120).toBeCloseTo(1, 12);
    expect(r.intervals).toHaveLength(1);
    expect(r.intervals[0]!.bounds.available).toBe(false);
    expect(JSON.stringify(data.table)).toBe(before);
    expect(r.counts).toEqual({
      total: 4,
      included: 4,
      missing: 0,
      invalid: 0,
      filtered: 0,
    });
  });
test("A8-05: singleton group diagnostics do not invent infinite endpoints", () => {
  const data = profileTable(parseCsv("group,x\nA,1.5\nB,2.5"), {
    id: "audit-singletons",
    name: "synthetic.csv",
    source: { kind: "local" },
    parseMs: 0,
  });
  const c = defaultAnalysis(data.profile);
  Object.assign(c, { method: "welch", x: "c1", group: "c0", groups: ["A", "B"] });
  const r = analyze(prepareAnalysisInput(data, c)).result;
  expect(r.assumptions.find((a) => a.id === "variance")?.detail).toContain(
    "unavailable for every group",
  );
  expect(JSON.stringify(r)).not.toMatch(/Infinity|NaN/);
  expect(r.unavailable).toContain("at least two");
});
for (const study of ["observational", "nonrandomized"] as const)
  test(`A8-06: random-allocation identification conflicts with ${study} design`, () => {
    const i = demonstration("causal");
    Object.assign(i.study, {
      study,
      identification: "randomized",
      randomAssignment: "unknown",
      strategyNotes: "An asserted random-allocation strategy.",
    });
    expect(evaluateEvidence(i).findings.find((f) => f.ruleId === "EC-17")!.status).toBe(
      "inconsistent",
    );
  });
for (const scope of ["sample", "population", "other-setting"] as const)
  test(`A8-03: explicit population category always retains generalization review with ${scope} scope`, () => {
    const i = readinessDemonstration();
    Object.assign(i.evidence.claim, { category: "population", scope });
    const result = evaluateEvidence(i.evidence);
    i.evaluations = [{ id: "audit-evaluation", key: evaluationKey(i.evidence), result }];
    i.state.binding!.evaluationId = "audit-evaluation";
    const c = assessReadiness(i).criteria.find((c) => c.definition.id === "RR-E3")!;
    expect(claimGeneralizes(i.evidence.claim)).toBe(true);
    expect(c.applicability).toBe("applicable");
    expect(c.status).toBe("Information required");
    expect(c.findings.find((f) => f.ruleId === "EC-20")!.status).toBe("concern");
    expect(c.findings.find((f) => f.ruleId === "EC-22")!.status).toBe("information");
    expect(presentationPrompts(i).some((q) => q.id === "scope")).toBe(true);
    expect(() => reviewCriterion(i, "RR-E3", "not-applicable", "Skip this")).toThrow();
    expect(c.findings.map((f) => f.ruleId)).toEqual(["EC-20", "EC-22"]);
  });
test("A8-03: genuinely sample-limited association still permits not applicable", () => {
  const i = readinessDemonstration();
  expect(claimGeneralizes(i.evidence.claim)).toBe(false);
  expect(
    assessReadiness(i).criteria.find((c) => c.definition.id === "RR-E3")!.status,
  ).toBe("Not applicable");
});
