import type { Control, ExperimentDefinition, ExperimentId } from "@/types/experiments";
const range = (
  key: string,
  label: string,
  initial: number,
  min: number,
  max: number,
  step: number,
  help: string,
): Control => ({ key, label, initial, min, max, step, help });
const select = (
  key: string,
  label: string,
  initial: string,
  options: string[],
  help: string,
): Control => ({ key, label, initial, options, help });
const n = range(
  "n",
  "Observations",
  80,
  40,
  400,
  20,
  "All generated observations enter the numerical summaries.",
);
const causalRef = {
  title: "Hernán & Robins · Causal Inference: What If",
  url: "https://miguelhernan.org/whatifbook",
};
const samplingRef = {
  title: "Statistics Canada · Probability sampling",
  url: "https://www150.statcan.gc.ca/n1/edu/power-pouvoir/ch13/prob/5214899-eng.htm",
};
export const experiments: ExperimentDefinition[] = [
  {
    id: "simpson",
    title: "Simpson’s paradox",
    difficulty: "Beginner",
    introduction:
      "Can two rising relationships combine into a falling one? Compare the same synthetic observations inside and across groups.",
    objectives: [
      "Compare pooled and within-group association.",
      "Explain how group composition and separation affect the result.",
    ],
    prediction:
      "Will the combined slope have the same sign as the slopes inside groups A and B?",
    reflection:
      "Which relationship answers your question, and what would you need to know about the groups?",
    explanation: [
      "The groups occupy different parts of the X–Y plane. Combining them mixes within-group variation with differences between group centers.",
      "A reversal is a mathematical property of these data. Choosing an aggregate or stratified result depends on the question and causal structure; aggregation is not always misleading.",
    ],
    assumptions: [
      "Two artificial groups, evenly spaced within-group X values, a shared within-group slope, and optional independent uniform Y noise.",
    ],
    limitations: [
      "These groups are invented. A reversal alone does not identify a causal explanation.",
    ],
    references: [
      {
        title: "Stanford Encyclopedia of Philosophy · Simpson’s Paradox",
        url: "https://plato.stanford.edu/entries/paradox-simpson/",
      },
    ],
    controls: [
      n,
      range(
        "share",
        "Group A share (%)",
        50,
        10,
        90,
        5,
        "Group counts are rounded to whole observations.",
      ),
      range(
        "separation",
        "Group separation",
        4,
        0,
        6,
        0.25,
        "Centers move in opposite X and Y directions.",
      ),
      range(
        "slope",
        "Within-group slope",
        1,
        -2,
        2,
        0.25,
        "The same slope is used in both groups.",
      ),
      range(
        "noise",
        "Y noise amplitude",
        0,
        0,
        2,
        0.25,
        "Independent uniform noise in ± this amount.",
      ),
    ],
  },
  {
    id: "sampling",
    title: "Sampling bias",
    difficulty: "Beginner",
    introduction:
      "Estimate a known population mean. Compare random selection with a sample that systematically misses a group.",
    objectives: [
      "Separate sampling variability from systematic bias.",
      "Compare methods and sample sizes against known population truth.",
    ],
    prediction: "Will a larger convenience sample approach the full population mean?",
    reflection:
      "Who has a chance of selection, and which population are you trying to describe?",
    explanation: [
      "The finite population has 800 people in group A and 200 in group B. Convenience sampling excludes B; its expected sample mean is the mean of A.",
      "Simple random sampling gives each size-n subset equal probability. Unequal sampling uses successive weighted selection without replacement; relative weights are not marginal inclusion probabilities. We show the unweighted sample mean to expose the effect of selection.",
      "Repeated estimates vary around their design expectation. Their average error estimates bias; their spread measures variability. A larger sample may reduce spread while leaving systematic bias.",
    ],
    assumptions: [
      "Fixed synthetic population of 1,000 with exact group means 40 and 40 + gap; centered uniform residuals within groups.",
      "Selection is without replacement. Each repetition independently selects from the same population.",
    ],
    limitations: [
      "This is a teaching population, not a survey weighting tool. Unequal-selection bias is estimated by Monte Carlo.",
    ],
    references: [samplingRef],
    controls: [
      select(
        "method",
        "Sampling method",
        "Simple random",
        ["Simple random", "Convenience", "Unequal weights"],
        "Convenience selects only A. Unequal weights use A weight 1 and the chosen B weight.",
      ),
      range(
        "n",
        "Sample size",
        100,
        20,
        1000,
        20,
        "An impossible sample size is reported as unavailable, never silently reduced.",
      ),
      range(
        "weight",
        "Group B relative weight",
        0.25,
        0,
        5,
        0.25,
        "Used only for unequal weights; zero excludes B.",
      ),
      range("gap", "Group mean gap", 40, 0, 60, 5, "Population truth is 40 + 0.2 × gap."),
      range(
        "trials",
        "Repeated samples",
        200,
        20,
        400,
        20,
        "More repetitions improve the Monte Carlo estimate, not the sampling design.",
      ),
    ],
  },
  {
    id: "confounding",
    title: "Confounding variables",
    difficulty: "Intermediate",
    introduction:
      "A known common cause changes both X and Y. Compare pooled regression with stratification and an adjusted slope.",
    objectives: [
      "Read an explicit causal model.",
      "Compare unadjusted and group-adjusted slopes with the model coefficient.",
    ],
    prediction:
      "If the true X → Y coefficient is zero, can the pooled slope still be positive?",
    reflection:
      "Which assumptions made adjustment useful here? Would you know they hold in an observational study?",
    explanation: [
      "Z is a binary common cause. X = δZ + U and Y = βX + γZ + E, with independent centered uniform U and E. The diagram describes this chosen model, not a discovery from correlation.",
      "The adjusted slope regresses group-demeaned Y on group-demeaned X, equivalent to OLS with an intercept and binary Z. When X has no within-group variation the effect is not identifiable from these observations.",
      "Adjustment recovers the coefficient only under appropriate model, measurement, overlap and confounding assumptions. Statistical adjustment alone cannot establish causality.",
    ],
    assumptions: [
      "Correct linear model, observed Z, no additional common causes, independent disturbances, and a shared X coefficient in both strata.",
    ],
    limitations: [
      "Finite samples add noise; the adjusted estimate need not equal β. Constant within-group X makes adjustment unavailable.",
    ],
    references: [causalRef],
    controls: [
      n,
      range("share", "Z = 1 share (%)", 50, 10, 90, 5, "Both strata remain represented."),
      range("delta", "Z effect on X (δ)", 3, 0, 6, 0.5, "Shifts X for Z = 1."),
      range(
        "gamma",
        "Z effect on Y (γ)",
        4,
        0,
        10,
        0.5,
        "Direct common-cause contribution to Y.",
      ),
      range(
        "beta",
        "True X effect (β)",
        0,
        -2,
        2,
        0.25,
        "Known only because this is a simulation.",
      ),
      range(
        "noiseX",
        "X noise amplitude",
        1,
        0,
        3,
        0.25,
        "Zero removes all within-stratum X variation.",
      ),
      range("noiseY", "Y noise amplitude", 1, 0, 3, 0.25, "Independent outcome noise."),
    ],
  },
  {
    id: "causation",
    title: "Correlation & causation",
    difficulty: "Intermediate",
    introduction:
      "Switch between a common cause, reverse causation and a direct effect. Compare observations with a modeled randomized intervention.",
    objectives: [
      "Distinguish association from intervention.",
      "Recognize alternative explanations and random imbalance.",
    ],
    prediction: "Will setting X to a new value change Y in each of these models?",
    reflection:
      "What did random assignment change, and what is still assumed about the experiment?",
    explanation: [
      "Common cause: X = aZ + Ux, Y = aZ + Uy. Reverse: Y = Z + Uy, X = aY + Ux. Direct: X = Z + Ux, Y = aX + Uy. All exogenous terms are independently drawn uniform values.",
      "An intervention replaces the X equation with randomized X = ± dose and removes arrows into X. The same units supply both potential outcomes. The paired model contrast is exactly zero without an X → Y path, and 2 × dose × a in the direct model.",
      "The realized randomized group contrast may differ from that paired effect because of finite-sample imbalance. Observational correlation does not reveal direction, rule out common causes, or prove an effect.",
    ],
    assumptions: [
      "The selected structural equations are taken as true; consistency, no interference and balanced randomized assignment. Z, Ux and Uy are independent uniform values; noise controls U amplitudes.",
    ],
    limitations: [
      "This intervention is computable only because all equations and disturbances are known. It is not real-world causal evidence.",
    ],
    references: [causalRef],
    controls: [
      n,
      select(
        "model",
        "Causal model",
        "Common cause",
        ["Common cause", "Reverse causation", "Direct effect"],
        "The causal diagram and intervention equation change with this choice.",
      ),
      range(
        "a",
        "Model coefficient (a)",
        2,
        0,
        3,
        0.25,
        "Meaning depends on the selected equation.",
      ),
      range(
        "noise",
        "Noise amplitude",
        1,
        0,
        3,
        0.25,
        "Independent Ux and Uy amplitudes; Z remains uniform in ±1.",
      ),
      range(
        "dose",
        "Intervention dose",
        1,
        0,
        3,
        0.25,
        "Assignments are −dose and +dose. At zero the group contrast is unavailable.",
      ),
    ],
  },
  {
    id: "outlier",
    title: "Outlier sensitivity",
    difficulty: "Beginner",
    introduction:
      "Add one synthetic point and watch different statistics respond. Modify or remove it without touching the base observations.",
    objectives: [
      "Compare resistant and sensitive summaries.",
      "Distinguish unusual values, leverage and evidence of error.",
    ],
    prediction: "Which will change most: the mean, median, correlation or fitted slope?",
    reflection:
      "What substantive reason would justify correcting or excluding an unusual real observation?",
    explanation: [
      "The base X values are evenly spaced from −2 to 2; Y = slope × X plus uniform noise. The candidate point is drawn with a different marker. Both panels use the same axes.",
      "An extreme Y can change the mean and sample standard deviation. A distant X has leverage and can strongly move a fitted line. The median often moves less, but no summary is immune in every dataset.",
      "An unusual value may be valid and informative. Investigate provenance, measurement and model fit; do not remove observations merely to improve a result. This control only removes an invented teaching point.",
    ],
    assumptions: [
      "Fixed base observations for each seed, sample size, slope and noise; the candidate is an explicit additional synthetic observation.",
    ],
    limitations: [
      "No automatic outlier test or recommendation to delete data. Sensitivity depends on the candidate’s location and the base sample.",
    ],
    references: [
      {
        title: "NIST · Detection of Outliers",
        url: "https://www.itl.nist.gov/div898/handbook/eda/section3/eda35h.htm",
      },
    ],
    controls: [
      range(
        "n",
        "Base observations",
        60,
        40,
        200,
        20,
        "The extra point is additional to this count.",
      ),
      range("slope", "Base slope", 1, -2, 2, 0.25, "Base linear relationship."),
      range(
        "noise",
        "Base noise amplitude",
        0.5,
        0,
        2,
        0.25,
        "Uniform noise in ± this amount.",
      ),
      select(
        "included",
        "Candidate point",
        "Included",
        ["Included", "Removed"],
        "Removal affects only the additional invented observation.",
      ),
      range(
        "x",
        "Candidate X",
        8,
        -20,
        20,
        0.5,
        "Move horizontally to explore leverage.",
      ),
      range(
        "y",
        "Candidate Y",
        -15,
        -30,
        30,
        1,
        "Move vertically to explore residual sensitivity.",
      ),
    ],
  },
  {
    id: "misleading",
    title: "Misleading visualizations",
    difficulty: "Beginner",
    introduction:
      "Keep one set of 60 synthetic observations fixed. Change the presentation and compare it with a clearly labeled reference.",
    objectives: [
      "Detect five presentation choices that can change a visual impression.",
      "Use denominators, labels and numerical summaries to check a chart.",
    ],
    prediction:
      "Which visual difference changes the data, which changes a subset, and which changes only the picture?",
    reflection:
      "Which settings communicate your question honestly, and what would you disclose?",
    explanation: [
      "Truncated bars magnify apparent length differences. The reference bars start at zero. Nonzero axes can be appropriate for line or scatter charts when the aim is to show variation and limits are clear; bar lengths encode magnitude from a baseline.",
      "Unequal axis spans change apparent steepness without changing r or slope. Histogram bins change apparent distribution shape. Connecting unordered nominal categories suggests a sequence that the labels do not possess.",
      "Selective display keeps the source intact but changes which observations are shown. Its subset statistics and denominator can differ. Here the selection rule is explicit, so the full and selected results can be compared.",
    ],
    assumptions: [
      "Three nominal groups of 20 observations, exact group X means 45/50/55 and Y means 96/100/104; centered uniform within-group variation.",
    ],
    limitations: [
      "The deliberate distortions are isolated to this lesson. Visualization Studio keeps its honest defaults. Reference settings are examples, not universal prescriptions.",
    ],
    references: [
      {
        title: "UK Government Analysis Function · Bar charts",
        url: "https://analysisfunction.civilservice.gov.uk/support/communicating-analysis/introduction-to-data-visualisation-e-learning/module-5-bar-charts/",
      },
    ],
    controls: [
      select(
        "mode",
        "Presentation lesson",
        "Truncated bars",
        [
          "Truncated bars",
          "Unequal scales",
          "Histogram bins",
          "Unordered line",
          "Selective observations",
        ],
        "Both views derive from the same fixed source.",
      ),
      range(
        "baseline",
        "Deliberate bar baseline",
        90,
        0,
        95,
        5,
        "Used only in the truncated-bar lesson; group means are at least 96.",
      ),
      range(
        "span",
        "Alternative Y-axis span",
        120,
        40,
        200,
        20,
        "Used only for unequal scales; center stays at 100.",
      ),
      range(
        "bins",
        "Alternative histogram bins",
        24,
        2,
        30,
        2,
        "Equal-width bins over the same observed Y range.",
      ),
      select(
        "order",
        "Nominal category order",
        "Alphabetical",
        ["Alphabetical", "Value descending"],
        "Used only for the inappropriate line; category labels have no natural order.",
      ),
      range(
        "cut",
        "Display only X ≥",
        50,
        40,
        60,
        1,
        "Used only for selective observations; may leave too few values for correlation.",
      ),
    ],
  },
  {
    id: "missing",
    title: "Missing-data bias",
    difficulty: "Intermediate",
    introduction:
      "Hide values through three explicit mechanisms. Compare the known complete mean with the available-case estimate.",
    objectives: [
      "Define MCAR, MAR conditional on observed Z, and MNAR.",
      "Separate intended missingness probabilities from realized missingness.",
    ],
    prediction:
      "Can two mechanisms with the same expected missingness rate produce different available-case means?",
    reflection:
      "What external knowledge or sensitivity analysis would you need when the missing values cannot be inspected?",
    explanation: [
      "MCAR assigns the same missingness probability to every unit, independent of Z and Y. MAR lets that probability depend on fully observed group Z; conditional on Z it does not depend on Y.",
      "MNAR makes the probability increase with the Y value that will be hidden. A logistic intercept is calibrated to the expected rate. The expected rate is not the realized fraction in a finite draw.",
      "The simulation knows the mechanism by construction. Observed data alone generally cannot conclusively distinguish MAR from MNAR. MAR does not mean harmless: available-case bias depends on the estimand, mechanism and design; deletion is not automatically appropriate.",
    ],
    assumptions: [
      "The same 1,000-unit population as Sampling, with Z always observed. Independent uniforms decide which Y values to mask.",
      "MAR probabilities: pA = r − 0.2δ, pB = r + 0.8δ; δ = strength × min(r/0.2, (1−r)/0.8). MNAR: logistic(b + 6 × strength × standardized Y), calibrated mean probability r.",
    ],
    limitations: [
      "No imputation or automatic deletion. Complete truth is visible here only to teach what real missing values conceal. Strength zero makes all three mechanisms MCAR.",
    ],
    references: [
      {
        title: "Carpenter & Smuk · Missing data: a statistical framework for practice",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7615108/",
      },
    ],
    controls: [
      select(
        "mechanism",
        "Missingness mechanism",
        "MCAR",
        ["MCAR", "MAR", "MNAR"],
        "Z remains observed in every mechanism.",
      ),
      range(
        "rate",
        "Expected missingness (%)",
        40,
        0,
        100,
        5,
        "A probability target; the realized missing fraction varies.",
      ),
      range(
        "strength",
        "Selection strength",
        1,
        0,
        1,
        0.1,
        "Used for MAR/MNAR. Zero gives equal probabilities.",
      ),
      range(
        "gap",
        "Group mean gap",
        40,
        0,
        60,
        5,
        "Known complete population mean is 40 + 0.2 × gap.",
      ),
    ],
  },
  {
    id: "multiple",
    title: "P-hacking & multiple testing",
    difficulty: "Intermediate",
    introduction:
      "Every null is true in this probability simulator. Try many calibrated tests and compare selective reporting with full disclosure.",
    objectives: [
      "Compare family-wise error with per-test α.",
      "Explain independence, Bonferroni adjustment and selective reporting.",
    ],
    prediction:
      "With 20 independent null tests at α = 0.05, how often will at least one appear significant?",
    reflection:
      "What would you preregister and report so that a reader knows how many analyses were attempted?",
    explanation: [
      "A correctly calibrated continuous-null p-value is Uniform(0,1). We simulate those p-values directly, rather than run an unvalidated test on invented data. This is a justified null-probability experiment, not a hypothesis-test calculator.",
      "For m independent tests, P(at least one false positive) = 1 − (1−α)^m. Bonferroni uses α/m per test and controls family-wise error at most α without requiring independence. Perfectly shared p-values illustrate a different dependence structure.",
      "The example family is always the first generated family. Reporting only its minimum conceals the number attempted; it does not change the full family’s error rate. A p-value is not the probability that a hypothesis is true. Small p-values alone do not establish importance or causality.",
    ],
    assumptions: [
      "All nulls true; continuous calibrated p-values; rejection means p < threshold. Independent or perfectly dependent tests as selected. Independent repeated families are approximated by a deterministic pseudorandom generator.",
    ],
    limitations: [
      "No raw-data test, effect size, power, false-discovery-rate estimate, optional stopping or realistic partial-dependence model. Monte Carlo rates fluctuate; the displayed standard error is theoretical.",
    ],
    references: [
      {
        title: "Stanford STATS 200 · Testing multiple hypotheses",
        url: "https://web.stanford.edu/class/stats200/Lecture11.pdf",
      },
      {
        title: "R · Adjust P-values for Multiple Comparisons",
        url: "https://search.r-project.org/R/refmans/stats/help/p.adjust.html",
      },
      {
        title: "ASA · Statement on Statistical Significance and P-Values",
        url: "https://www.amstat.org/asa/files/pdfs/P-ValueStatement.pdf",
      },
    ],
    controls: [
      range(
        "tests",
        "Tests per family",
        20,
        1,
        200,
        1,
        "At most 400,000 null draws per run.",
      ),
      range(
        "alpha",
        "Significance threshold (α)",
        0.05,
        0,
        1,
        0.01,
        "Comparison uses strict p < α; adjustment uses α/m.",
      ),
      range(
        "trials",
        "Repeated families",
        1000,
        100,
        2000,
        100,
        "Each family is a fresh null experiment.",
      ),
      select(
        "dependence",
        "Test dependence",
        "Independent",
        ["Independent", "Perfectly shared"],
        "Shared means every test in a family has exactly the same p-value.",
      ),
      select(
        "reporting",
        "Reporting choice",
        "All attempted tests",
        ["All attempted tests", "Only minimum p"],
        "Changes disclosure, never the generated p-values or family-wise metrics.",
      ),
    ],
  },
];
export function definition(id: ExperimentId) {
  const d = experiments.find((e) => e.id === id);
  if (!d) throw new Error("Unknown experiment.");
  return d;
}
export function initialConfig(id: ExperimentId) {
  return {
    id,
    seed: 20261209,
    parameters: Object.fromEntries(
      definition(id).controls.map((c) => [c.key, c.initial]),
    ),
  };
}
