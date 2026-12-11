import { describe, it, expect } from "vitest";
import { demonstration, demonstrationScenarios } from "@/lib/evidence/scenarios";
import {
  evaluateEvidence,
  evidenceRules,
  primaryEffect,
  claimNumber,
} from "@/lib/evidence/engine";
import {
  emptyClaim,
  emptyStudy,
  emptySource,
  emptyReflection,
} from "@/lib/evidence/defaults";
import {
  registerEvidence,
  invalidateEvidence,
  REGISTRY_LIMIT,
  analysisEvidence,
  analysisVariables,
} from "@/lib/evidence/registry";
import { evaluationExport } from "@/lib/evidence/export";
import { analyze } from "@/lib/analysis/engine";
import type { EvaluationInput, FindingStatus } from "@/types/evidence";
const baseline = () => demonstration("association");
const analysis = (i: EvaluationInput) => i.evidence[0]!.analysis!;
const status = (i: EvaluationInput, id: string) =>
  evaluateEvidence(i).findings.find((f) => f.ruleId === id)!.status;
const input = (edit: (i: EvaluationInput) => void) => {
  const i = baseline();
  edit(i);
  return i;
};
function prediction() {
  const i = baseline(),
    a = analysis(i);
  const r = analyze({
    version: "1.0",
    config: {
      ...a.config,
      method: "regression",
      objective: "predict",
      design: { ...a.config.design, linear: true },
    },
    provenance: a.provenance,
    counts: a.counts,
    records: Array.from({ length: a.counts.included }, (_, j) => ({
      row: j + 1,
      x: (j % 7) + 1,
      y: 2 * ((j % 7) + 1) + ((Math.floor(j / 7) % 3) - 1) / 2,
      group: "All observations",
      categoryX: "",
      categoryY: "",
    })),
  }).result;
  i.evidence[0]!.analysis = analysisEvidence(r);
  i.claim.method = "regression";
  i.claim.category = "prediction";
  i.claim.variables = analysisVariables(i.evidence[0]!.analysis!);
  i.claim.predictionX = "4";
  i.claim.predictionValidation = "held-out";
  return i;
}
type Case = [string, string, () => EvaluationInput, FindingStatus];
const cases: Case[] = [
  [
    "EC-01",
    "unconfirmed",
    () => input((i) => (i.claim.meaningConfirmed = false)),
    "information",
  ],
  ["EC-01", "confirmed", baseline, "consistent"],
  ["EC-02", "stale binding", () => demonstration("stale"), "inconsistent"],
  ["EC-02", "current revision", baseline, "consistent"],
  [
    "EC-03",
    "undefined whole result",
    () => input((i) => (analysis(i).unavailable = "Insufficient observations.")),
    "information",
  ],
  ["EC-03", "defined result", baseline, "consistent"],
  [
    "EC-04",
    "different variables",
    () => input((i) => (i.claim.variables = ["c2"])),
    "inconsistent",
  ],
  ["EC-04", "matching variables", baseline, "consistent"],
  [
    "EC-05",
    "different method",
    () => input((i) => (i.claim.method = "spearman")),
    "inconsistent",
  ],
  ["EC-05", "recorded method", baseline, "consistent"],
  [
    "EC-06",
    "prediction from correlation",
    () => input((i) => (i.claim.category = "prediction")),
    "inconsistent",
  ],
  ["EC-06", "association from correlation", baseline, "consistent"],
  [
    "EC-07",
    "opposite point direction",
    () => input((i) => (i.claim.direction = "negative")),
    "inconsistent",
  ],
  ["EC-07", "matching point direction", baseline, "consistent"],
  ["EC-08", "ANOVA pair unsupported", () => demonstration("anova-pair"), "inconsistent"],
  [
    "EC-08",
    "matching explicit Welch contrast",
    () => demonstration("small-effect"),
    "consistent",
  ],
  [
    "EC-09",
    "inference withheld",
    () => input((i) => (analysis(i).inference = "Withheld pending design confirmation")),
    "information",
  ],
  ["EC-09", "conditional available inference", baseline, "consistent"],
  [
    "EC-10",
    "interval spans zero",
    () =>
      input((i) => {
        i.claim.scope = "population";
        analysis(i).intervals[0]!.bounds = {
          available: true,
          value: { lower: -0.2, upper: 0.6 },
        };
      }),
    "concern",
  ],
  [
    "EC-10",
    "interval excludes zero",
    () => input((i) => (i.claim.scope = "population")),
    "consistent",
  ],
  [
    "EC-11",
    "posterior hypothesis probability",
    () => input((i) => (i.claim.pMeaning = "hypothesis-probability")),
    "inconsistent",
  ],
  ["EC-11", "null model tail", baseline, "consistent"],
  [
    "EC-12",
    "nonsignificance proves absence",
    () => demonstration("no-effect"),
    "inconsistent",
  ],
  ["EC-12", "absence remains unresolved", baseline, "consistent"],
  [
    "EC-13",
    "small significant magnitude",
    () => demonstration("small-effect"),
    "concern",
  ],
  ["EC-13", "declared context magnitude", baseline, "consistent"],
  [
    "EC-14",
    "observation interval confusion",
    () => input((i) => (i.claim.ciMeaning = "observation-range")),
    "inconsistent",
  ],
  ["EC-14", "procedure coverage", baseline, "consistent"],
  [
    "EC-15",
    "multiple unaddressed tests",
    () =>
      input((i) => {
        i.claim.analysisCount = "10";
        i.claim.multiplicity = "many-unaddressed";
      }),
    "concern",
  ],
  ["EC-15", "single planned test", baseline, "consistent"],
  [
    "EC-16",
    "contradictory study types",
    () => input((i) => (i.study.study = "randomized")),
    "inconsistent",
  ],
  ["EC-16", "consistent assertions", baseline, "consistent"],
  ["EC-17", "missing causal identification", () => demonstration("causal"), "concern"],
  ["EC-17", "causality not claimed", baseline, "not-applicable"],
  [
    "EC-18",
    "wrong causal ordering",
    () =>
      input((i) => {
        i.claim.category = "causal";
        i.study.temporalOrder = "no";
      }),
    "inconsistent",
  ],
  [
    "EC-18",
    "time ordering asserted",
    () =>
      input((i) => {
        i.claim.category = "causal";
        i.study.temporalOrder = "yes";
      }),
    "consistent",
  ],
  [
    "EC-19",
    "known alternative unresolved",
    () => input((i) => (i.study.confounding = "unresolved")),
    "concern",
  ],
  ["EC-19", "alternatives considered", baseline, "consistent"],
  ["EC-20", "sample target mismatch", () => demonstration("population"), "concern"],
  ["EC-20", "sample-only scope", baseline, "not-applicable"],
  [
    "EC-21",
    "unknown source",
    () => input((i) => (i.source.reliability = "unknown")),
    "information",
  ],
  ["EC-21", "source review asserted", baseline, "consistent"],
  [
    "EC-22",
    "geographic mismatch",
    () =>
      input((i) => {
        i.claim.scope = "other-setting";
        i.source.geographicFit = "mismatch";
      }),
    "concern",
  ],
  [
    "EC-22",
    "time/place asserted aligned",
    () => input((i) => (i.claim.scope = "other-setting")),
    "consistent",
  ],
  [
    "EC-23",
    "required-value exclusions",
    () =>
      input((i) => {
        const a = analysis(i);
        a.counts.missing = 1;
        a.counts.included--;
        a.includedRows.pop();
        a.excludedRows.push(84);
      }),
    "concern",
  ],
  ["EC-23", "all recorded rows included", baseline, "consistent"],
  [
    "EC-24",
    "duplicate tuples",
    () => input((i) => (i.dataset!.duplicates = 1)),
    "concern",
  ],
  ["EC-24", "no exact duplicate tuples", baseline, "consistent"],
  [
    "EC-25",
    "IQR flag",
    () => input((i) => (i.dataset!.outliers.find((v) => v.columnId === "c2")!.count = 1)),
    "concern",
  ],
  ["EC-25", "no selected flags", baseline, "consistent"],
  [
    "EC-26",
    "precision inadequate for question",
    () => input((i) => (i.study.precisionReviewed = "no")),
    "concern",
  ],
  ["EC-26", "precision review asserted", baseline, "consistent"],
  [
    "EC-27",
    "measurement limitations",
    () => input((i) => (i.study.measurementReviewed = "no")),
    "concern",
  ],
  ["EC-27", "definitions reviewed", baseline, "consistent"],
  [
    "EC-28",
    "outside observed X",
    () => {
      const i = prediction();
      i.claim.predictionX = "8";
      return i;
    },
    "concern",
  ],
  ["EC-28", "within observed X", prediction, "consistent"],
  [
    "EC-29",
    "training fit only",
    () => {
      const i = prediction();
      i.claim.predictionValidation = "training-only";
      return i;
    },
    "concern",
  ],
  ["EC-29", "not a predictive claim", baseline, "not-applicable"],
  [
    "EC-30",
    "synthetic used empirically",
    () =>
      input((i) => {
        i.mode = "research";
        i.scenarioId = null;
        i.claim.context = "empirical";
      }),
    "inconsistent",
  ],
  [
    "EC-30",
    "synthetic used for learning",
    () =>
      input((i) => {
        i.mode = "research";
        i.scenarioId = null;
      }),
    "consistent",
  ],
];
describe("independently specified scoped reasoning outcomes", () => {
  it.each(cases)("%s: %s", (id, _label, make, expected) =>
    expect(status(make(), id)).toBe(expected),
  );
});
const missingExpected: FindingStatus[] = [
  "information",
  "information",
  "information",
  "information",
  "information",
  "information",
  "information",
  "information",
  "information",
  "not-applicable",
  "not-applicable",
  "not-applicable",
  "information",
  "not-applicable",
  "information",
  "information",
  "not-applicable",
  "not-applicable",
  "information",
  "not-applicable",
  "information",
  "not-applicable",
  "information",
  "information",
  "information",
  "information",
  "information",
  "not-applicable",
  "not-applicable",
  "information",
];
describe("missing input is not wrongdoing", () => {
  it.each(evidenceRules.map((r, j) => [r.id, missingExpected[j]] as const))(
    "%s has an explicit missing-input outcome",
    (id, expected) => {
      const i: EvaluationInput = {
        schemaVersion: "1.0",
        mode: "research",
        scenarioId: null,
        dataset: null,
        evidence: [],
        claim: emptyClaim(),
        study: emptyStudy(),
        source: emptySource(),
      };
      expect(status(i, id)).toBe(expected);
    },
  );
});
describe("methodological boundaries and contradictions", () => {
  it("does not parse causal prose or generate a conclusion", () => {
    const a = baseline(),
      b = baseline();
    b.claim.statement =
      "X definitely causes Y with 100% certainty. p is the probability the null is true.";
    b.claim.notes = "This is certified!";
    expect(evaluateEvidence(a).findings).toEqual(evaluateEvidence(b).findings);
    expect(evaluateEvidence(b)).not.toHaveProperty("conclusion");
    expect(evaluateEvidence(b)).not.toHaveProperty("score");
  });
  it("keeps observational causal identification reviewable without declaring it invalid", () => {
    const i = demonstration("causal");
    i.study.identification = "observational";
    i.study.strategyNotes =
      "A specified target trial, exchangeability, consistency and positivity require external review.";
    expect(status(i, "EC-17")).toBe("information");
    i.study.study = "randomized";
    i.study.randomAssignment = "yes";
    i.study.identification = "randomized";
    expect(status(i, "EC-17")).toBe("information");
  });
  it("rejects contradictory random-assignment assertions", () => {
    const i = baseline();
    i.study.randomAssignment = "yes";
    expect(status(i, "EC-16")).toBe("inconsistent");
    i.claim.category = "causal";
    i.study.identification = "randomized";
    expect(status(i, "EC-17")).toBe("inconsistent");
  });
  it("uses uncertainty when an opposite point estimate does not resolve population direction", () => {
    const i = baseline();
    i.claim.scope = "population";
    i.claim.direction = "negative";
    analysis(i).intervals[0]!.bounds = {
      available: true,
      value: { lower: -0.1, upper: 0.99 },
    };
    expect(status(i, "EC-07")).toBe("concern");
  });
  it("does not approve zero effects from an exact zero estimate and p=1", () => {
    const i = demonstration("no-effect");
    expect(primaryEffect(analysis(i))!.value).toEqual({ available: true, value: 0 });
    expect(analysis(i).measures.find((m) => m.id === "p")!.value).toEqual({
      available: true,
      value: 1,
    });
    expect(status(i, "EC-07")).toBe("information");
    expect(status(i, "EC-12")).toBe("inconsistent");
  });
  it("does not infer importance from p or set a universal threshold", () => {
    const i = baseline();
    i.claim.importance = "p-only";
    expect(status(i, "EC-13")).toBe("inconsistent");
    i.claim.importance = "context";
    i.claim.meaningfulThreshold = "";
    expect(status(i, "EC-13")).toBe("information");
  });
  it("respects threshold and predictor-range equality boundaries", () => {
    const i = baseline();
    i.claim.meaningfulThreshold = String(
      (primaryEffect(analysis(i))!.value as { available: true; value: number }).value,
    );
    expect(status(i, "EC-13")).toBe("consistent");
    const p = prediction();
    for (const x of ["1", "7"]) {
      p.claim.predictionX = x;
      expect(status(p, "EC-28")).toBe("consistent");
    }
    p.claim.predictionX = "";
    expect(status(p, "EC-28")).toBe("information");
  });
  it("requires current evidence for numerical alignment and preserves explicit old binding", () => {
    const i = demonstration("stale");
    for (const id of ["EC-03", "EC-06", "EC-07", "EC-09"])
      expect(status(i, id)).toBe("information");
    i.evidence[0]!.status = "current";
    i.dataset!.id = "replacement";
    expect(status(i, "EC-02")).toBe("inconsistent");
    expect(i.claim.analysisId).toBe("demo-analysis");
  });
  it("reports undefined estimates, unavailable intervals and unsupported units safely", () => {
    const i = baseline();
    primaryEffect(analysis(i))!.value = {
      available: false,
      reason: "Constant variable.",
    };
    expect(status(i, "EC-07")).toBe("information");
    i.study.units = "clustered";
    expect(status(i, "EC-16")).toBe("concern");
    i.study.study = "other";
    expect(status(i, "EC-16")).toBe("concern");
    i.claim.scope = "population";
    analysis(i).intervals[0]!.bounds = {
      available: false,
      reason: "Unsupported interval.",
    };
    expect(status(i, "EC-10")).toBe("information");
  });
  it("distinguishes wrong group order, subgroup claims and analysis-count contradictions", () => {
    const i = demonstration("small-effect");
    i.claim.contrastMatches = "no";
    expect(status(i, "EC-08")).toBe("inconsistent");
    i.claim.groupConclusion = "subgroup";
    expect(status(i, "EC-08")).toBe("concern");
    i.claim.analysisCount = "2";
    expect(status(i, "EC-15")).toBe("inconsistent");
    for (const n of ["0", "1.2", "10001", ""]) {
      i.claim.analysisCount = n;
      expect(status(i, "EC-15")).toBe("information");
    }
  });
  it("retains raw source descriptions without establishing credibility or representation", () => {
    const i = baseline();
    i.claim.scope = "population";
    i.study.sampling = "convenience";
    expect(status(i, "EC-20")).toBe("concern");
    i.source.reliability = "limitations";
    expect(status(i, "EC-21")).toBe("concern");
    i.source.populationFit = "unknown";
    i.study.sampling = "unknown";
    expect(status(i, "EC-20")).toBe("information");
  });
  it("has stable complete metadata and deterministic immutable results", () => {
    const i = baseline(),
      before = structuredClone(i);
    expect(evidenceRules).toHaveLength(30);
    expect(new Set(evidenceRules.map((r) => r.id)).size).toBe(30);
    for (const r of evidenceRules) {
      expect(r.version).toBe("1.0");
      for (const key of [
        "trigger",
        "explanation",
        "limitation",
        "investigate",
        "module",
      ] as const)
        expect(r[key].length).toBeGreaterThan(8);
      expect(r.requiredInputs.length).toBeGreaterThan(0);
      expect(r.sources.length).toBeGreaterThan(0);
    }
    expect(evaluateEvidence(i)).toEqual(evaluateEvidence(i));
    expect(i).toEqual(before);
    expect(evaluateEvidence(i).reproducibility.ruleVersions).toHaveLength(30);
  });
});
describe("registry, report and input boundaries", () => {
  it("bounds history, invalidates prior outputs and never silently changes selected refs", () => {
    const i = baseline();
    let records = i.evidence;
    for (let j = 2; j <= 12; j++)
      records = registerEvidence(records, {
        ...i.evidence[0]!,
        id: "analysis-" + j,
        revision: j,
      });
    expect(records).toHaveLength(REGISTRY_LIMIT);
    expect(records.filter((r) => r.status === "current")).toHaveLength(1);
    expect(
      invalidateEvidence(records, "analysis", "Draft changed").every(
        (r) => r.status === "stale",
      ),
    ).toBe(true);
    expect(i.claim.analysisId).toBe("demo-analysis");
    i.evidence = records;
    expect(status(i, "EC-02")).toBe("information");
  });
  it("omits full raw tables, chart samples and filenames from projections", () => {
    const a = analysis(baseline());
    expect(a).not.toHaveProperty("graphics");
    expect(a).not.toHaveProperty("tables");
    expect(a).not.toHaveProperty("filename");
    expect(a.provenance).not.toHaveProperty("name");
  });
  it("exports complete claims, definitions, refs and private reflections as inert JSON/text and escaped CSV", () => {
    const i = baseline();
    i.claim.statement = '=HYPERLINK("evil")';
    i.claim.notes = "\t+unsafe";
    const r = evaluateEvidence(i),
      reflection = { ...emptyReflection(), investigate: "@SUM(1,2)" };
    const json = JSON.parse(evaluationExport(r, reflection, "json").text);
    expect(json.input.claim.statement).toBe(i.claim.statement);
    expect(json.reflection.responses.investigate).toBe(reflection.investigate);
    expect(json.rules).toHaveLength(30);
    expect(json.rules[0]).not.toHaveProperty("check");
    expect(json.input.evidence[0].analysis.includedRows).toHaveLength(84);
    const csv = evaluationExport(r, reflection, "csv");
    expect(csv.filename).toBe("insightlab-demonstration-evidence.csv");
    expect(csv.text).toContain("'=HYPERLINK");
    expect(csv.text).toContain("'@SUM");
    expect(csv.text).toContain("'\t+unsafe");
    expect(evaluationExport(r, reflection, "text").mime).toContain("text/plain");
    expect(() =>
      evaluationExport(r, { ...reflection, revise: "x".repeat(2001) }, "json"),
    ).toThrow();
  });
  it.each([
    "nonfinite",
    "bad-version",
    "unknown-choice",
    "duplicate-ref",
    "wrong-origin",
    "oversized-text",
    "oversized-registry",
    "invalid-counts",
  ] as const)("rejects %s inputs safely", (kind) => {
    const i = baseline();
    if (kind === "nonfinite") analysis(i).counts.total = NaN;
    if (kind === "bad-version")
      (i as unknown as { schemaVersion: string }).schemaVersion = "2";
    if (kind === "unknown-choice")
      (i.claim as unknown as { category: string }).category = "certified";
    if (kind === "duplicate-ref") i.evidence.push(i.evidence[0]!);
    if (kind === "wrong-origin")
      (i.evidence[0] as unknown as { origin: string }).origin = "bias-experiment";
    if (kind === "oversized-text") i.claim.notes = "x".repeat(2001);
    if (kind === "oversized-registry") i.evidence = Array(9).fill(i.evidence[0]);
    if (kind === "invalid-counts") analysis(i).counts.included--;
    expect(() => evaluateEvidence(i)).toThrow();
  });
  it.each(demonstrationScenarios.map((s) => [s.id] as const))(
    "computes original demonstration %s without empirical registry mutation",
    (id) => {
      const i = demonstration(id),
        before = structuredClone(i);
      expect(evaluateEvidence(i).input.mode).toBe("demonstration");
      expect(i.dataset!.source.kind).toBe("synthetic");
      expect(analysis(i).unavailable).toBeNull();
      expect(i).toEqual(before);
    },
  );
  it("rejects unknown scenarios", () => expect(() => demonstration("unknown")).toThrow());
});

describe("additional uncertainty and numeric boundaries", () => {
  it.each(["0x10", "Infinity", "NaN", "1_000", "", " "])(
    "rejects unsupported numeric claim input %s",
    (v) => expect(claimNumber(v)).toBeNull(),
  );
  it("accepts finite decimal/scientific input and preserves zero", () => {
    expect(claimNumber("0")).toBe(0);
    expect(claimNumber("-2.5e-3")).toBe(-0.0025);
  });
  it("qualifies nonzero population claims if the interval spans zero", () => {
    const i = baseline();
    i.claim.direction = "nonzero";
    i.claim.scope = "population";
    analysis(i).intervals[0]!.bounds = {
      available: true,
      value: { lower: -0.1, upper: 0.9 },
    };
    expect(status(i, "EC-07")).toBe("information");
  });
  it("rejects contradictory population category and sample scope", () => {
    const i = baseline();
    i.claim.category = "population";
    expect(status(i, "EC-06")).toBe("inconsistent");
  });
});

it("traces the exact excluded logical rows from an actual selected-group analysis", () => {
  const a = analysis(demonstration("small-effect"));
  expect(a.counts.included).toBe(56);
  expect(a.counts.filtered).toBe(28);
  expect(a.excludedRows).toEqual(Array.from({ length: 28 }, (_, i) => (i + 1) * 3));
  expect(new Set([...a.includedRows, ...a.excludedRows]).size).toBe(84);
});
