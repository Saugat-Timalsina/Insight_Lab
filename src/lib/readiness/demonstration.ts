import { parseCsv } from "@/lib/csv/parse";
import { profileTable } from "@/lib/profiling/profile";
import { defaultAnalysis } from "@/content/statistical-methods";
import { prepareAnalysisInput } from "@/lib/analysis/input";
import { analyze } from "@/lib/analysis/engine";
import { defaultSpec } from "@/lib/visualization/recommendations";
import { prepareChart, chartPage } from "@/lib/visualization/transform";
import {
  datasetEvidence,
  analysisEvidence,
  chartEvidence,
} from "@/lib/evidence/registry";
import {
  emptyClaim,
  emptyStudy,
  emptySource,
  emptyReflection,
} from "@/lib/evidence/defaults";
import { evaluateEvidence } from "@/lib/evidence/engine";
import { evaluationKey } from "@/lib/evidence/session";
import { emptyReadiness } from "./catalog";
import type { ReadinessInput } from "@/types/readiness";
// Original deterministic toy fixture: no real observations, identities or external data.
export function readinessDemonstration(): ReadinessInput {
  const csv =
    "synthetic_site,shade_index,temperature_c\n" +
    Array.from({ length: 36 }, (_, j) => {
      const x = (j % 6) + 1,
        y = 28 - x * 0.6 + ([-0.8, 0.2, 0.6][Math.floor(j / 6) % 3] ?? 0);
      return `${j % 2 ? "Fictional west" : "Fictional east"},${x},${j === 8 ? "" : y.toFixed(1)}`;
    }).join("\n");
  const data = profileTable(parseCsv(csv), {
    id: "readiness-demo-v1",
    name: "original-synthetic-shade.csv",
    source: { kind: "synthetic", exampleId: "readiness-shade-v1" },
    parseMs: 0,
  });
  const config = defaultAnalysis(data.profile);
  Object.assign(config, {
    method: "pearson",
    objective: "associate",
    x: "c1",
    y: "c2",
    group: "",
  });
  Object.assign(config.design, {
    study: "observational",
    units: "independent",
    sampling: "convenience",
    aligned: true,
    measurement: true,
    distribution: true,
  });
  const analysis = analysisEvidence(analyze(prepareAnalysisInput(data, config)).result);
  const spec = defaultSpec(data.profile, "scatter");
  Object.assign(spec, {
    x: "c1",
    y: "c2",
    title: "Synthetic shade index and temperature",
    xLabel: "Synthetic shade index (toy units)",
    yLabel: "Synthetic temperature (°C)",
  });
  const chart = chartEvidence(chartPage(prepareChart(data, spec), 0));
  const claim = emptyClaim(),
    study = emptyStudy(),
    source = emptySource();
  Object.assign(claim, {
    question: "How are shade index and temperature associated in this fictional sample?",
    population: "Fictional locations in two invented sites",
    statement:
      "Illustrative sample association only; no causal or population conclusion.",
    category: "association",
    direction: "negative",
    method: "pearson",
    variables: ["c1", "c2"],
    scope: "sample",
    meaningConfirmed: true,
    analysisId: "demo-analysis-1",
    chartId: "demo-chart-1",
    context: "learning",
    pMeaning: "model-tail",
    nullMeaning: "uncertain",
    ciMeaning: "coverage",
    importance: "context",
    multiplicity: "single-planned",
  });
  Object.assign(study, {
    study: "observational",
    sampling: "convenience",
    units: "independent",
    measurementReviewed: "yes",
    precisionReviewed: "unknown",
    selection: "unresolved",
    confounding: "unresolved",
    reverseCausation: "unknown",
  });
  Object.assign(source, {
    description:
      "Original deterministic synthetic fixture, model v1.0. Formula: x=(j mod 6)+1; y=28−0.6x+cycling offsets (−0.8,0.2,0.6). No seed or real collection. One intentionally blank temperature at zero-based j=8; repeated records are intentional toy repetitions.",
    samplePopulation: "36 fictional observations in invented east/west sites",
    timeCoverage: "No real time; one imagined occasion",
    geography: "No real geography",
    definitions:
      "Shade index is a toy numeric scale; temperature is an invented Celsius-like outcome. Independent units and model assumptions are teaching assertions, not validated properties.",
    reliability: "limitations",
    populationFit: "unknown",
    temporalFit: "unknown",
    geographicFit: "unknown",
  });
  const evidence: ReadinessInput["evidence"] = {
    schemaVersion: "1.0",
    mode: "demonstration",
    scenarioId: "readiness-shade-v1",
    dataset: datasetEvidence(data.profile),
    claim,
    study,
    source,
    evidence: [
      {
        id: "demo-analysis-1",
        revision: 1,
        origin: "computed",
        kind: "analysis",
        datasetId: data.profile.id,
        status: "current",
        reason:
          "Computed with existing Statistics Lab engine from the original toy fixture.",
        analysis,
        chart: null,
      },
      {
        id: "demo-chart-1",
        revision: 1,
        origin: "computed",
        kind: "chart",
        datasetId: data.profile.id,
        status: "current",
        reason:
          "Computed with existing Studio transformer from the original toy fixture.",
        analysis: null,
        chart,
      },
    ],
  };
  const result = evaluateEvidence(evidence),
    state = emptyReadiness();
  state.project = {
    ...state.project,
    title: "Synthetic shade study — original teaching project",
    objectives:
      "Inspect an invented association; examine missingness and model assumptions; practice limiting a claim.",
    hypothesisUse: "no",
    context:
      "Every value and study assertion is synthetic. This is an isolated teaching example, not the learner’s research.",
    limitations:
      "No real observations, population or collection. Deliberate missingness and duplicate toy combinations. Representation, precision and alternative explanations remain unresolved.",
    reproduction:
      "Use readinessDemonstration() version 1.0 in this source checkout with its dependency lockfile. The documented formula and missing entry recreate all 36 toy records; no random seed is used.",
  };
  state.binding = {
    datasetId: data.profile.id,
    question: claim.question,
    analysisId: claim.analysisId,
    chartId: claim.chartId,
    evaluationId: "demo-evaluation-1",
  };
  return {
    state,
    evidence,
    evaluations: [{ id: "demo-evaluation-1", key: evaluationKey(evidence), result }],
    evidenceReflection: emptyReflection(),
    mode: "demonstration",
  };
}
