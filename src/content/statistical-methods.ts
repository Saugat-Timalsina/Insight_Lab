import type { AnalysisConfig, StatisticalMethod } from "@/types/analysis";
import type { DatasetProfile } from "@/types/dataset";
export const statisticalMethods: {
  id: StatisticalMethod;
  name: string;
  question: string;
  why: string;
  assumptions: string;
  limits: string;
  alternatives: string;
  bias: string;
  reference: string;
}[] = [
  {
    id: "descriptive",
    name: "Descriptive statistics",
    question: "What values and variability are present in this sample?",
    why: "Summarize one numeric measurement, optionally within categorical groups.",
    assumptions:
      "A meaningful measurement scale; independent, defensibly modeled units for a t interval of a population mean.",
    limits:
      "A sample summary does not establish representativeness. Mean intervals are individual, model-based intervals, not a range containing 95% of observations.",
    alternatives:
      "Inspect distributions and the source in Dataset Doctor; compare mean with median.",
    bias: "sampling",
    reference: "https://www.itl.nist.gov/div898/handbook/eda/section3/eda352.htm",
  },
  {
    id: "pearson",
    name: "Pearson correlation",
    question: "How strong is the linear association between two measurements?",
    why: "Uses paired numeric values, retaining their measurement distances.",
    assumptions:
      "Each X/Y pair belongs to the same unit; units independent. The parametric test assumes a suitable bivariate-normal model; Fisher-z intervals are approximate.",
    limits:
      "r does not measure every nonlinear relationship, practical importance or causal effect. Outliers and restricted ranges matter.",
    alternatives:
      "Spearman for monotonic rank association; inspect the scatterplot and subgroups.",
    bias: "simpson",
    reference:
      "https://www.stat.ethz.ch/R-manual/R-devel/library/stats/html/cor.test.html",
  },
  {
    id: "spearman",
    name: "Spearman rank correlation",
    question:
      "Do higher values of one measurement tend to accompany higher or lower values of another?",
    why: "Computes Pearson correlation of average ranks, supporting numeric ordinal measurements and monotonic patterns.",
    assumptions:
      "Correctly aligned pairs and independent units. Permutation inference assumes exchangeable pairings under independence; large-sample inference is approximate.",
    limits:
      "No general rank-correlation confidence interval is provided. Small/medium samples use exact or seeded permutation inference; the p-value procedure is explicitly labeled.",
    alternatives:
      "Pearson for linear association in measurement units; a justified ordinal or nonlinear model elsewhere.",
    bias: "causation",
    reference:
      "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.spearmanr.html",
  },
  {
    id: "regression",
    name: "Simple linear regression",
    question: "How does average Y vary with X within the observed range?",
    why: "Fits Y = intercept + slope × X by ordinary least squares, with fitted values and residuals.",
    assumptions:
      "Aligned measurements, independent errors, linear conditional mean, constant error variance, and a defensible normal-error model for the reported t inference.",
    limits:
      "The slope is an association in Y-units per X-unit. Prediction is not causation. No prediction interval or extrapolation calculator is supplied.",
    alternatives:
      "Transformations or nonlinear/robust models may be appropriate after examining residuals; they are not substituted automatically.",
    bias: "outlier",
    reference: "https://www.itl.nist.gov/div898/handbook/pmd/section1/pmd141.htm",
  },
  {
    id: "welch",
    name: "Welch’s independent t-test",
    question: "How do the means of two independent groups differ?",
    why: "Compares two numeric group means without assuming equal variances.",
    assumptions:
      "Independent units and independent groups; a defensible approximate t model for the group means, with sufficient information about distributions and influential values.",
    limits:
      "A p-value does not quantify practical importance. The primary effect is the raw mean difference, in outcome units. Nonrandom groups do not identify treatment effects.",
    alternatives:
      "Paired t-test for genuinely matched units; robust, permutation or rank methods may address a different question elsewhere.",
    bias: "confounding",
    reference: "https://www.itl.nist.gov/div898/handbook/eda/section3/eda353.htm",
  },
  {
    id: "paired",
    name: "Paired-samples t-test",
    question: "What is the average within-unit difference X minus Y?",
    why: "Uses one difference per validated unit ID, preserving the matching rather than treating repeated measurements as independent samples.",
    assumptions:
      "Exactly one source row per nonmissing unique ID; X/Y refer to that same unit; different units independent; defensible normal/approximate t model for differences.",
    limits:
      "Missing either measurement excludes the whole pair. Constant differences produce a degenerate standard-error model. Matching alone does not control time trends or establish causation.",
    alternatives:
      "Welch for independent groups; a justified repeated-measures, robust or paired permutation model elsewhere.",
    bias: "missing",
    reference: "https://www.itl.nist.gov/div898/handbook/prc/section3/prc311.htm",
  },
  {
    id: "anova",
    name: "One-way ANOVA",
    question: "Are the population means of independent groups all equal?",
    why: "Partitions variation into between-group and within-group sums of squares for 2–8 groups.",
    assumptions:
      "Independent groups/units, normal or adequately justified error model and common population variance; the learner must explicitly justify that model.",
    limits:
      "An omnibus result does not identify which groups differ. Eta-squared describes this sample’s variance decomposition, not variance caused by a treatment. No post-hoc comparisons are generated.",
    alternatives:
      "Welch for two groups; Welch ANOVA, robust models or planned comparisons with multiplicity control elsewhere.",
    bias: "multiple",
    reference: "https://www.itl.nist.gov/div898/handbook/prc/section4/prc431.htm",
  },
  {
    id: "chi-square",
    name: "Chi-square independence",
    question: "Are two categorical variables associated in this sample?",
    why: "Compares observed cell counts with counts expected under independence.",
    assumptions:
      "One count per independent unit, mutually exclusive categories and an appropriate sampling model. This implementation requires every expected count ≥5 for an asymptotic p-value.",
    limits:
      "Sparse tables retain observed/expected counts and Cramer’s V while inference is withheld. No Yates correction, exact test or automatic category merging is applied.",
    alternatives:
      "A justified Fisher/exact or Monte Carlo procedure, or scientifically justified recoding outside this workspace.",
    bias: "sampling",
    reference:
      "https://www.stat.ethz.ch/R-manual/R-devel/library/stats/html/chisq.test.html",
  },
];
export function methodDefinition(id: StatisticalMethod) {
  const m = statisticalMethods.find((m) => m.id === id);
  if (!m) throw new Error("Choose a supported method.");
  return m;
}
export function defaultAnalysis(profile: DatasetProfile): AnalysisConfig {
  const numeric = profile.columns.filter((c) => c.type === "numeric" && !c.identifier);
  return {
    method: "descriptive",
    objective: "describe",
    x: numeric[0]?.id ?? "",
    y: numeric[1]?.id ?? "",
    group: "",
    groups: [],
    pairId: "",
    confidence: 0.95,
    seed: 20261209,
    design: {
      study: "unknown",
      units: "unknown",
      sampling: "unknown",
      aligned: false,
      paired: false,
      measurement: false,
      equalVariance: false,
      distribution: false,
      linear: false,
      comparison: "unknown",
    },
  };
}
export function recommendMethods(c: AnalysisConfig, p: DatasetProfile) {
  let candidates: StatisticalMethod[] =
    c.objective === "describe"
      ? ["descriptive"]
      : c.objective === "associate"
        ? ["pearson", "spearman"]
        : c.objective === "predict"
          ? ["regression"]
          : c.objective === "categorical"
            ? ["chi-square"]
            : c.design.comparison === "paired"
              ? ["paired"]
              : c.groups.length > 2
                ? ["anova"]
                : c.design.comparison === "independent"
                  ? ["welch"]
                  : ["welch", "paired", "anova"];
  const numeric = p.columns.filter((c) => c.type === "numeric" && !c.identifier).length,
    categorical = p.columns.filter((c) =>
      ["categorical", "boolean"].includes(c.type),
    ).length;
  const cautions = [
    "Recommendations are starting points for discussion, not methodological approval.",
  ];
  if (c.design.study === "unknown")
    cautions.push(
      "Confirm observational versus experimental study design; a CSV cannot determine it.",
    );
  if (c.design.units !== "independent")
    cautions.push(
      "Independence must be justified by the research design, not by occupying different rows. Clustered/repeated-unit designs need methods beyond this module.",
    );
  if (c.objective === "compare" && c.design.comparison === "unknown")
    cautions.push(
      "Confirm whether the comparison uses independent groups or matched measurements.",
    );
  if (c.objective === "categorical" && categorical < 2) {
    cautions.push(
      "Two categorical/boolean variables are required; do not turn numeric measurements into categories silently.",
    );
    candidates = [];
  }
  if (
    c.objective !== "categorical" &&
    numeric < (c.objective === "associate" || c.objective === "predict" ? 2 : 1)
  ) {
    cautions.push(
      "The accepted dataset does not contain enough compatible numeric measurements. Review types and identifiers in Dataset Doctor.",
    );
    candidates = [];
  }
  return { methods: candidates.map(methodDefinition), cautions };
}
