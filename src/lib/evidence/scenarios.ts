import { parseCsv } from "@/lib/csv/parse";
import { profileTable } from "@/lib/profiling/profile";
import { prepareAnalysisInput } from "@/lib/analysis/input";
import { analyze } from "@/lib/analysis/engine";
import { defaultAnalysis } from "@/content/statistical-methods";
import { analysisEvidence, datasetEvidence, analysisVariables } from "./registry";
import { emptyClaim, emptyStudy, emptySource } from "./defaults";
import type { EvaluationInput } from "@/types/evidence";
export const demonstrationScenarios = [
  {
    id: "association",
    title: "A qualified association",
    focus: "Match a positive estimate with a limited association claim.",
    expected:
      "EC-07 checks the estimated direction; EC-17 is not applicable because causality is not claimed.",
  },
  {
    id: "causal",
    title: "Association used as a causal claim",
    focus: "An observational association has no documented identification strategy.",
    expected:
      "EC-17 raises a concern; observational causal research is not categorically rejected.",
  },
  {
    id: "no-effect",
    title: "Nonsignificance used as proof of no effect",
    focus: "A null-like result is given an unsupported absence interpretation.",
    expected:
      "EC-12 identifies the interpretation inconsistency; it does not assert an effect exists.",
  },
  {
    id: "population",
    title: "A selected sample generalized to a population",
    focus: "A convenience sample has a documented target mismatch.",
    expected: "EC-20 raises a generalization concern even if an estimate is precise.",
  },
  {
    id: "small-effect",
    title: "A precise but practically small difference",
    focus: "The computed mean difference is below a declared one-unit threshold.",
    expected:
      "EC-13 compares the point magnitude with the learner-defined threshold; it does not prove population triviality.",
  },
  {
    id: "anova-pair",
    title: "An omnibus ANOVA used for a specific pair",
    focus: "The omnibus result is presented as identifying an A-versus-B difference.",
    expected:
      "EC-08 identifies missing pairwise evidence; it does not compute a post-hoc test.",
  },
  {
    id: "stale",
    title: "A claim bound to a stale result",
    focus: "The selected revision was superseded by changed settings.",
    expected:
      "EC-02 marks the binding inconsistent; aligned numerical findings require current evidence.",
  },
] as const;
export function demonstration(id: string): EvaluationInput {
  if (!demonstrationScenarios.some((s) => s.id === id))
    throw new Error("Unknown demonstration.");
  const comparison = ["small-effect", "anova-pair"].includes(id);
  const csv =
    "unit,group,x,y\n" +
    Array.from({ length: 84 }, (_, i) => {
      const group = ["A", "B", "C"][i % 3]!,
        x = (i % 7) + 1;
      const outcome =
        id === "small-effect"
          ? (group === "A" ? 10.01 : 10) + ((Math.floor(i / 3) % 7) - 3) / 1000
          : id === "anova-pair"
            ? (i % 3) * 4 + (Math.floor(i / 3) % 7) / 2
            : x;
      const y =
        id === "no-effect"
          ? ([0, 1, 0, -1, 0, 1, -1][Math.floor(i / 7) % 7] ?? 0)
          : 2 * x + ((Math.floor(i / 7) % 3) - 1) / 2;
      return `u${i + 1},${group},${comparison ? outcome : x},${y}`;
    }).join("\n");
  const data = profileTable(parseCsv(csv), {
    id: "demo-" + id,
    name: "original-demonstration.csv",
    source: { kind: "synthetic", exampleId: "evidence-" + id },
    parseMs: 0,
  });
  const config = defaultAnalysis(data.profile);
  config.method =
    id === "small-effect" ? "welch" : id === "anova-pair" ? "anova" : "pearson";
  config.x = "c2";
  config.y = "c3";
  config.group = comparison ? "c1" : "";
  config.groups = id === "small-effect" ? ["A", "B"] : [];
  config.design = {
    study: "observational",
    units: "independent",
    sampling: id === "population" ? "convenience" : "probability",
    aligned: true,
    paired: false,
    measurement: true,
    equalVariance: true,
    distribution: true,
    linear: true,
    comparison: "independent",
  };
  const analysis = analysisEvidence(analyze(prepareAnalysisInput(data, config)).result),
    claim = emptyClaim(),
    study = emptyStudy(),
    source = emptySource();
  Object.assign(claim, {
    question: "How do the recorded measurements relate in this fictional sample?",
    population: "Fictional enrolled participants",
    statement:
      "A learner-supplied illustrative claim; review the structured meaning below.",
    category: comparison ? "difference" : "association",
    variables: analysisVariables(analysis),
    method: config.method,
    direction: "positive",
    scope: "sample",
    meaningConfirmed: true,
    analysisId: "demo-analysis",
    pMeaning: "model-tail",
    nullMeaning: "uncertain",
    ciMeaning: "coverage",
    importance: "context",
    meaningfulThreshold: comparison ? "1" : "0.2",
    thresholdReason: "An original demonstration criterion, not a universal threshold.",
    multiplicity: "single-planned",
    groupConclusion: comparison ? "selected-contrast" : "overall",
    contrastMatches: "yes",
  });
  Object.assign(study, {
    study: "observational",
    sampling: config.design.sampling,
    units: "independent",
    randomAssignment: "no",
    temporalOrder: "unknown",
    confounding: "reviewed",
    reverseCausation: "reviewed",
    selection: "reviewed",
    precisionReviewed: "yes",
    measurementReviewed: "yes",
  });
  Object.assign(source, {
    description:
      "Original deterministic synthetic data generated by InsightLab for a reasoning demonstration.",
    samplePopulation: "Fictional enrolled participants",
    timeCoverage: "One fictional collection period",
    geography: "One fictional setting",
    definitions:
      "x and y are fictional numeric measurements; unit is unique and group is categorical.",
    reliability: "reviewed",
    populationFit: "aligned",
    temporalFit: "aligned",
    geographicFit: "aligned",
  });
  if (id === "causal") claim.category = "causal";
  if (id === "no-effect") {
    claim.direction = "zero";
    claim.nullMeaning = "proves-none";
  }
  if (id === "population") {
    claim.category = "population";
    claim.scope = "population";
    claim.population = "All fictional residents";
    source.populationFit = "mismatch";
  }
  if (id === "anova-pair") {
    claim.groupConclusion = "specific-pair";
    claim.direction = "nonzero";
  }
  return {
    schemaVersion: "1.0",
    mode: "demonstration",
    scenarioId: id,
    dataset: datasetEvidence(data.profile),
    claim,
    study,
    source,
    evidence: [
      {
        id: "demo-analysis",
        revision: 1,
        origin: "computed",
        kind: "analysis",
        datasetId: data.profile.id,
        status: id === "stale" ? "stale" : "current",
        reason:
          id === "stale"
            ? "Settings changed after this result."
            : "Original computed demonstration.",
        analysis,
        chart: null,
      },
    ],
  };
}
