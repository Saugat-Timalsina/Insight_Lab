import type {
  ResearchClaim,
  StudyAssertions,
  SourceAssertions,
  ReflectionResponses,
} from "@/types/evidence";
export function emptyClaim(): ResearchClaim {
  return {
    question: "",
    population: "",
    statement: "",
    notes: "",
    limitations: "",
    category: "association",
    variables: [],
    method: "none",
    direction: "unspecified",
    scope: "sample",
    meaningConfirmed: false,
    analysisId: "",
    chartId: "",
    context: "learning",
    groupConclusion: "overall",
    contrastMatches: "unknown",
    pMeaning: "unknown",
    nullMeaning: "unknown",
    ciMeaning: "unknown",
    importance: "unknown",
    meaningfulThreshold: "",
    thresholdReason: "",
    alpha: 0.05,
    analysisCount: "1",
    multiplicity: "unknown",
    predictionX: "",
    predictionValidation: "unknown",
  };
}
export function emptyStudy(): StudyAssertions {
  return {
    study: "unknown",
    sampling: "unknown",
    units: "unknown",
    randomAssignment: "unknown",
    temporalOrder: "unknown",
    identification: "unknown",
    strategyNotes: "",
    confounding: "unknown",
    reverseCausation: "unknown",
    selection: "unknown",
    precisionReviewed: "unknown",
    measurementReviewed: "unknown",
  };
}
export function emptySource(): SourceAssertions {
  return {
    description: "",
    samplePopulation: "",
    timeCoverage: "",
    geography: "",
    definitions: "",
    reliability: "unknown",
    populationFit: "unknown",
    temporalFit: "unknown",
    geographicFit: "unknown",
  };
}
export function emptyReflection(): ReflectionResponses {
  return { investigate: "", alternatives: "", revise: "" };
}
