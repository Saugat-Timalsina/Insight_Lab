import { claimGeneralizes } from "./session";
import { formatValue } from "@/lib/visualization/svg";
import { EVIDENCE_VERSION } from "@/types/evidence";
import type {
  EvaluationInput,
  EvidenceEvaluation,
  EvidenceFinding,
  RuleDefinition,
  FindingStatus,
  AnalysisEvidence,
} from "@/types/evidence";
import type { StatisticalMethod } from "@/types/analysis";
import { analysisVariables, REGISTRY_LIMIT } from "./registry";
import { claimChoices, studyChoices, sourceChoices } from "@/content/evidence-fields";
import { statisticalMethods } from "@/content/statistical-methods";
const all = statisticalMethods.map((m) => m.id);
const asa = {
    title: "ASA statement on p-values",
    url: "https://www.amstat.org/asa/files/pdfs/P-ValueStatement.pdf",
  },
  ciSource = {
    title: "Greenland et al.: statistical misinterpretations",
    url: "https://link.springer.com/article/10.1007/s10654-016-0149-3",
  },
  strobe = {
    title: "STROBE reporting checklist",
    url: "https://www.strobe-statement.org/checklists/",
  },
  causal = {
    title: "Hernán: observational causal inference",
    url: "https://hsph.harvard.edu/profile/miguel-hernan/",
  },
  anovaSource = {
    title: "NIST one-way ANOVA",
    url: "https://www.itl.nist.gov/div898/handbook/prc/section4/prc431.htm",
  },
  olsSource = {
    title: "NIST linear least squares",
    url: "https://www.itl.nist.gov/div898/handbook/pmd/section1/pmd141.htm",
  };
type Outcome = Pick<EvidenceFinding, "status" | "observed" | "missing">;
type Context = ReturnType<typeof context>;
type Rule = RuleDefinition & { check: (c: Context) => Outcome };
const outcome = (
  status: FindingStatus,
  observed: string,
  ...missing: string[]
): Outcome => ({ status, observed, missing });
const info = (observed: string, ...missing: string[]) =>
  outcome("information", observed, ...missing);
const na = (observed = "This structured claim does not invoke this check.") =>
  outcome("not-applicable", observed);
const ok = (s: string) => outcome("consistent", s);
const concern = (s: string, ...m: string[]) => outcome("concern", s, ...m);
const bad = (s: string) => outcome("inconsistent", s);
export function claimNumber(text: string): number | null {
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(text.trim())) return null;
  const value = Number(text);
  return Number.isFinite(value) ? value : null;
}
export function primaryEffect(a: AnalysisEvidence) {
  const id = (
    {
      pearson: "r",
      spearman: "rho",
      regression: "slope",
      welch: "difference",
      paired: "difference",
      anova: "eta2",
      "chi-square": "cramers-v",
      descriptive: "mean",
    } as const
  )[a.method];
  return a.measures.find((m) => m.id === id);
}
function context(i: EvaluationInput) {
  const record = i.evidence.find(
      (r) => r.kind === "analysis" && r.id === i.claim.analysisId,
    ),
    a = record?.analysis ?? null;
  const chart = i.evidence.find((r) => r.kind === "chart" && r.id === i.claim.chartId);
  const current =
    !!record &&
    record.status === "current" &&
    !!i.dataset &&
    record.datasetId === i.dataset.id;
  const variablesMatch =
    !!a &&
    i.claim.variables.length > 0 &&
    JSON.stringify([...i.claim.variables].sort()) ===
      JSON.stringify(analysisVariables(a).sort());
  const aligned = current && !!a && variablesMatch && i.claim.method === a.method;
  const effect = a ? primaryEffect(a) : undefined;
  const value = effect?.value.available ? effect.value.value : null;
  const p = a?.measures.find((m) => m.id === "p");
  const inferenceWithheld = a?.inference.startsWith("Withheld") ?? true;
  const signed =
    !!a && ["pearson", "spearman", "regression", "welch", "paired"].includes(a.method);
  const interval = a?.intervals.find((v) =>
    a.method === "regression"
      ? v.label === "Slope interval"
      : a.method === "pearson"
        ? v.label === "Pearson correlation interval"
        : a.method === "welch"
          ? v.label === "Mean difference interval"
          : a.method === "paired"
            ? v.label === "Paired mean difference interval"
            : false,
  );
  return {
    i,
    c: i.claim,
    s: i.study,
    src: i.source,
    d: i.dataset,
    record,
    a,
    chart,
    current,
    aligned,
    value,
    effect,
    p,
    inferenceWithheld,
    signed,
    interval,
  };
}
const needed = () =>
  info(
    "No current, variable- and method-matched analysis is bound to this claim.",
    "Select current analysis evidence and confirm its method and variables.",
  );
function define(
  id: string,
  title: string,
  category: RuleDefinition["category"],
  trigger: string,
  requiredInputs: string[],
  explanation: string,
  investigate: string,
  module: string,
  check: Rule["check"],
  methods: StatisticalMethod[] = all,
  sources: RuleDefinition["sources"] = [strobe],
  limitation = "This finding applies only to the supplied structured inputs; free text and student assertions are not independently verified.",
): Rule {
  return {
    id,
    version: EVIDENCE_VERSION,
    title,
    category,
    trigger,
    requiredInputs,
    explanation,
    investigate,
    module,
    methods,
    sources,
    limitation,
    check,
  };
}
export const evidenceRules: Rule[] = [
  define(
    "EC-01",
    "Confirm the intended meaning",
    "Traceability",
    "Missing question, claim, or explicit meaning confirmation.",
    ["claim.question", "claim.statement", "claim.meaningConfirmed"],
    "Structured choices define what is checked. Notes and claim prose are retained but are not semantically analyzed.",
    "Check that category, scope, direction and selected variables express your intended meaning.",
    "/evidence-checker",
    ({ c }) =>
      !c.question.trim() || !c.statement.trim() || !c.meaningConfirmed
        ? info(
            "The intended structured meaning is not fully confirmed.",
            "Research question, intended claim and meaning confirmation.",
          )
        : ok(
            "The student confirmed the structured claim meaning; the text was not interpreted.",
          ),
  ),
  define(
    "EC-02",
    "Use current evidence",
    "Traceability",
    "Missing, stale, evicted or different-dataset analysis.",
    ["claim.analysisId", "evidence.status", "dataset.id"],
    "A claim must remain bound to an explicit result revision. New outputs never silently replace that binding.",
    "Return to Statistics Lab, apply settings, then explicitly select the current revision.",
    "/statistics-lab",
    ({ record, current, c }) =>
      !record
        ? info(
            c.analysisId
              ? "The selected evidence revision is no longer in the bounded session registry."
              : "No analysis revision is selected.",
            "A current analysis reference.",
          )
        : current
          ? ok(
              `Analysis ${record.id}, revision ${record.revision}, matches the accepted dataset.`,
            )
          : bad(
              `The bound analysis is stale or belongs to another dataset. ${record.reason}`,
            ),
  ),
  define(
    "EC-03",
    "Check result availability",
    "Traceability",
    "Analysis unavailable or no usable estimate.",
    ["analysis.unavailable", "analysis.measures"],
    "A completed computation may still have undefined statistics; unavailable does not mean zero.",
    "Inspect the source counts and unavailable reasons in Statistics Lab.",
    "/statistics-lab",
    ({ a, current }) =>
      !a || !current
        ? needed()
        : a.unavailable
          ? info(
              `Analysis unavailable: ${a.unavailable}`,
              "Supported data and method configuration.",
            )
          : ok(
              "The analysis has no whole-analysis unavailable state; individual unavailable measures remain explicit.",
            ),
  ),
  define(
    "EC-04",
    "Match the research variables",
    "Claim alignment",
    "Claim variables differ from the analysis variables.",
    ["claim.variables", "analysis.config"],
    "Only the measurements actually analyzed can support a numerical claim. Pair-ID metadata is not a scientific outcome variable.",
    "Compare internal column identities and definitions, including the grouping variable.",
    "/dataset-doctor",
    ({ a, c }) =>
      !a || !c.variables.length
        ? info(
            "Research variables or analysis evidence are missing.",
            "Selected research variables.",
          )
        : JSON.stringify([...c.variables].sort()) ===
            JSON.stringify(analysisVariables(a).sort())
          ? ok(
              "Claim variables match the analyzed measurement/category/group identities.",
            )
          : bad("The research-variable set differs from the analyzed variable set."),
  ),
  define(
    "EC-05",
    "Match the stated method",
    "Claim alignment",
    "Claim method differs from bound method.",
    ["claim.method", "analysis.method"],
    "The stated method must identify the actual computed analysis.",
    "Choose the method recorded by the selected evidence revision.",
    "/statistics-lab",
    ({ a, c }) =>
      !a || c.method === "none"
        ? info(
            "The relevant analysis method has not been identified.",
            "Claim method and analysis reference.",
          )
        : a.method === c.method
          ? ok(`The claim and evidence both name ${a.method}.`)
          : bad(`The claim names ${c.method}; the bound analysis computed ${a.method}.`),
  ),
  define(
    "EC-06",
    "Match claim category and method",
    "Claim alignment",
    "Unsupported method for the structured claim category.",
    ["claim.category", "analysis.method"],
    "Method fit is a scoped starting point, not approval of a research design. A descriptive claim may summarize any computed analysis.",
    "Review the question and estimand in the method library.",
    "/statistics-lab",
    ({ a, c, aligned }) =>
      !aligned || !a
        ? needed()
        : c.category === "population" && c.scope === "sample"
          ? bad(
              "The population-generalization category conflicts with the included-sample scope.",
            )
          : c.category === "causal"
            ? info(
                "These statistical methods do not themselves supply causal identification.",
                "A justified causal design and identification strategy.",
              )
            : (
                  {
                    association: ["pearson", "spearman", "chi-square"],
                    difference: ["welch", "paired", "anova"],
                    prediction: ["regression"],
                  } as Record<string, string[]>
                )[c.category]?.includes(a.method) === false
              ? bad(
                  `${a.method} does not directly compute the selected ${c.category} estimand.`,
                )
              : ok(
                  `The ${a.method} output can inform the selected category within its method limits.`,
                ),
  ),
  define(
    "EC-07",
    "Compare claimed and estimated direction",
    "Claim alignment",
    "Signed direction differs, is unspecified, or uncertainty spans zero.",
    ["claim.direction", "analysis.measures", "analysis.intervals"],
    "Direction refers to r/rho/slope, A−B for Welch or X−Y for paired tests. Point estimates and population direction are different statements.",
    "Inspect the point estimate and supported interval in Statistics Lab; check orientation.",
    "/statistics-lab",
    ({ c, aligned, value, signed, interval }) =>
      !aligned
        ? needed()
        : c.category === "descriptive"
          ? na(
              "Descriptive levels have no universal positive/negative relationship direction.",
            )
          : c.direction === "unspecified"
            ? info(
                "No relationship/difference direction was supplied.",
                "An intended direction, or a non-directional claim.",
              )
            : !signed
              ? info(
                  "This method does not provide a signed pairwise direction.",
                  "A supported signed contrast; omnibus F and Cramer V have no signed direction.",
                )
              : value === null
                ? info("The directional estimate is unavailable.", "A defined estimate.")
                : c.direction === "zero"
                  ? info(
                      `The estimate is ${formatValue(value)}. A zero point estimate or a null test does not establish population equivalence.`,
                      "A planned equivalence design and scientifically justified margins if absence is the question.",
                    )
                  : c.direction === "nonzero"
                    ? value === 0
                      ? concern(
                          "The point estimate is zero; uncertainty and the precise estimand still require review.",
                        )
                      : c.scope !== "sample" &&
                          (!interval?.bounds.available ||
                            (interval.bounds.value.lower <= 0 &&
                              interval.bounds.value.upper >= 0))
                        ? info(
                            `The point estimate is nonzero (${formatValue(value)}), but supported interval evidence does not resolve a population departure from zero.`,
                            "Review uncertainty for the population estimand.",
                          )
                        : ok(
                            `The point estimate is nonzero (${formatValue(value)}); this alone does not establish a population effect.`,
                          )
                    : (c.direction === "positive" && value < 0) ||
                        (c.direction === "negative" && value > 0)
                      ? c.scope !== "sample" &&
                        interval?.bounds.available &&
                        interval.bounds.value.lower <= 0 &&
                        interval.bounds.value.upper >= 0
                        ? concern(
                            `The estimate (${formatValue(value)}) points opposite the claim, while its interval spans zero; population direction remains unresolved.`,
                          )
                        : bad(
                            `The estimate (${formatValue(value)}) has the opposite sign to the structured claim. This is a point-estimate inconsistency, not proof of the opposite population effect.`,
                          )
                      : value === 0
                        ? info(
                            "The point estimate is zero, so a signed direction is unresolved.",
                          )
                        : c.scope !== "sample" &&
                            (!interval?.bounds.available ||
                              (interval.bounds.value.lower <= 0 &&
                                interval.bounds.value.upper >= 0))
                          ? info(
                              `The estimate (${formatValue(value)}) has the claimed sign, but supported interval evidence does not resolve population direction.`,
                              "Review appropriate uncertainty; no unsupported interval is added.",
                            )
                          : ok(
                              `The point estimate (${formatValue(value)}) has the claimed sign; this scoped consistency does not establish causality.`,
                            ),
  ),
  define(
    "EC-08",
    "Respect group-comparison scope",
    "Claim alignment",
    "Specific pair from ANOVA, unsupported subgroup or reversed contrast.",
    ["claim.groupConclusion", "claim.contrastMatches", "analysis.config.groups"],
    "An omnibus ANOVA evaluates equality across groups; it does not identify a particular differing pair. Subgroup analyses need their own evidence and plan.",
    "Use the displayed contrast orientation or plan justified follow-up analyses with an educator.",
    "/statistics-lab",
    ({ a, c, aligned }) =>
      !aligned || !a
        ? needed()
        : a.method === "anova" && c.groupConclusion === "specific-pair"
          ? bad("The bound ANOVA is omnibus; no post-hoc pairwise analysis was computed.")
          : c.groupConclusion === "subgroup"
            ? concern(
                "A subgroup conclusion needs an explicitly matching subgroup analysis and a planned comparison strategy.",
                "Subgroup-specific evidence and multiplicity plan.",
              )
            : ["welch", "paired"].includes(a.method) && c.category === "difference"
              ? c.contrastMatches === "no"
                ? bad(
                    "The student reports that the claimed contrast does not match the displayed order/groups.",
                  )
                : c.contrastMatches === "unknown"
                  ? info(
                      "The group/measurement order has not been confirmed.",
                      "Confirm A−B or X−Y orientation.",
                    )
                  : ok(
                      "The student confirms the displayed contrast order; substantive interpretation is still their responsibility.",
                    )
              : na(),
    all,
    [anovaSource],
  ),
  define(
    "EC-09",
    "Separate estimates from withheld inference",
    "Statistical interpretation",
    "Design-gated or unavailable inferential results.",
    ["analysis.inference", "analysis.measures", "claim.scope"],
    "Descriptive estimates can remain available while model-based inference is withheld.",
    "Review inference gates, unavailable p-values and interval definitions.",
    "/statistics-lab",
    ({ a, aligned, c, inferenceWithheld, p }) =>
      !aligned || !a
        ? needed()
        : c.category === "descriptive" && c.scope === "sample"
          ? na("A sample description need not assert model-based inference.")
          : inferenceWithheld
            ? info(a.inference, "Justified study-design/model information.")
            : p && !p.value.available
              ? info(
                  `The p-value is unavailable: ${p.value.reason}`,
                  "A supported inferential procedure, if needed for the claim.",
                )
              : ok(
                  "The recorded inference is conditional on the stated assumptions; those assumptions are not verified by this finding.",
                ),
    all,
    [asa],
  ),
  define(
    "EC-10",
    "Review uncertainty with directional claims",
    "Statistical interpretation",
    "Population signed claim lacks an interval or interval spans zero.",
    ["claim.direction", "claim.scope", "analysis.intervals"],
    "An interval describes model-based uncertainty for a named estimand, not scientific certainty.",
    "Inspect interval width, coverage level, model and research units.",
    "/statistics-lab",
    ({ c, aligned, signed, interval }) =>
      !["positive", "negative"].includes(c.direction) || c.scope === "sample"
        ? na()
        : !aligned
          ? needed()
          : !signed
            ? na("No supported signed estimand is available.")
            : !interval?.bounds.available
              ? info(
                  "No supported directional interval is available.",
                  "Appropriate uncertainty for the intended estimand.",
                )
              : interval.bounds.value.lower <= 0 && interval.bounds.value.upper >= 0
                ? concern(
                    "The supported interval spans zero; population direction remains uncertain.",
                  )
                : ok(
                    "The supported interval excludes zero; this conditional interval result does not establish practical importance or causality.",
                  ),
    all,
    [ciSource],
  ),
  define(
    "EC-11",
    "Interpret p-values under a model",
    "Statistical interpretation",
    "Explicit p-value meaning selection.",
    ["claim.pMeaning", "analysis.measures[id=p]"],
    "A p-value summarizes tail incompatibility under a specified null model; it is not a posterior probability of a hypothesis or a chance-only explanation.",
    "Explain the null model and what was conditioned on, in your own words.",
    "/bias-explorer#multiple",
    ({ c, p, aligned }) =>
      c.pMeaning === "unknown"
        ? p
          ? info(
              "No p-value meaning has been stated.",
              "Structured p-value interpretation.",
            )
          : na()
        : c.pMeaning !== "model-tail"
          ? bad(
              "The selected p-value interpretation assigns a probability to a hypothesis or a chance-only explanation, which this p-value does not provide.",
            )
          : !aligned || !p?.value.available
            ? info(
                "The definition is appropriate, but a current supported p-value is not available.",
              )
            : ok(
                "The selected definition is consistent with a null-model tail probability; the model assumptions still matter.",
              ),
    all,
    [asa],
  ),
  define(
    "EC-12",
    "Do not equate nonsignificance with absence",
    "Statistical interpretation",
    "An explicit assertion that the result proves no effect.",
    ["claim.nullMeaning", "analysis.measures[id=p]", "claim.alpha"],
    "A large p-value does not establish equivalence or prove a zero effect. A small p-value is also not a practical-importance claim.",
    "Inspect effect and interval; an equivalence question needs planned margins and a suitable analysis.",
    "/bias-explorer#multiple",
    ({ c, p }) =>
      c.nullMeaning === "proves-none"
        ? bad(
            `The selected interpretation claims proof of no effect.${p?.value.available ? ` Recorded p${p.qualifier ?? "="}${formatValue(p.value.value)}, comparison threshold=${c.alpha}.` : ""} A null test does not supply that proof.`,
          )
        : c.nullMeaning === "uncertain"
          ? ok("The student does not treat nonsignificance as proof of absence.")
          : p
            ? info("The interpretation of a nonsignificant result has not been stated.")
            : na(),
    all,
    [asa, ciSource],
  ),
  define(
    "EC-13",
    "Separate magnitude from significance",
    "Statistical interpretation",
    "Importance is based on p alone or a learner-defined magnitude is supplied.",
    [
      "claim.importance",
      "claim.meaningfulThreshold",
      "claim.thresholdReason",
      "analysis.measures[primary-effect]",
    ],
    "Importance depends on the research context and effect units. A learner threshold is a declared criterion, not an InsightLab standard.",
    "Name the effect metric, units and justified threshold; inspect uncertainty around its magnitude.",
    "/statistics-lab",
    ({ c, aligned, value, effect, a }) =>
      c.importance === "p-only"
        ? bad(
            "The structured claim uses a small p-value as proof of practical importance.",
          )
        : c.importance === "unknown"
          ? info(
              "Practical importance has not been reviewed.",
              "Context-specific effect interpretation.",
            )
          : !aligned || !a
            ? needed()
            : a.method === "descriptive"
              ? na(
                  "A descriptive level needs its own context; no universal importance threshold is applied.",
                )
              : !c.meaningfulThreshold.trim() ||
                  claimNumber(c.meaningfulThreshold) === null ||
                  Number(c.meaningfulThreshold) <= 0 ||
                  !c.thresholdReason.trim()
                ? info(
                    "A positive finite magnitude threshold and its rationale are missing.",
                    "Threshold in the displayed primary-effect metric and an independent rationale.",
                  )
                : value === null
                  ? info("The primary effect is unavailable.")
                  : Math.abs(value) < Number(c.meaningfulThreshold)
                    ? concern(
                        `The absolute ${effect?.label} point estimate (${formatValue(Math.abs(value))}) is below the student's declared threshold (${c.meaningfulThreshold}). This does not prove a practically negligible population effect.`,
                      )
                    : ok(
                        `The point magnitude reaches the student's declared ${effect?.label} threshold; uncertainty and the rationale still require review.`,
                      ),
    all,
    [asa],
  ),
  define(
    "EC-14",
    "Interpret confidence intervals correctly",
    "Statistical interpretation",
    "Explicit interval meaning selection.",
    ["claim.ciMeaning", "analysis.intervals"],
    "Frequentist confidence describes a procedure’s repeated-sampling coverage under assumptions, not a probability for a fixed parameter or a fraction of observations.",
    "Identify the named estimand and distinguish confidence from prediction intervals.",
    "/statistics-lab",
    ({ c, a }) =>
      c.ciMeaning === "unknown"
        ? a?.intervals.length
          ? info(
              "The interval meaning has not been confirmed.",
              "Structured interval interpretation.",
            )
          : na()
        : c.ciMeaning !== "coverage"
          ? bad(
              "The selected confidence-interval interpretation describes parameter probability or observation coverage, which this interval does not supply.",
            )
          : a?.intervals.some((v) => v.bounds.available)
            ? ok("The selected meaning describes procedure coverage under a model.")
            : info(
                "The definition is appropriate, but no supported interval is recorded.",
              ),
    all,
    [ciSource],
  ),
  define(
    "EC-15",
    "Make multiple-analysis decisions visible",
    "Statistical interpretation",
    "Unknown/contradictory analysis count or an unaddressed comparison family.",
    ["claim.analysisCount", "claim.multiplicity"],
    "Selecting results after many analyses can distort inference. A reported plan is an assertion, not an automatic correction.",
    "Document the full analysis family, prespecification, subgroup choices and multiplicity strategy.",
    "/bias-explorer#multiple",
    ({ c }) =>
      !/^\d+$/.test(c.analysisCount) ||
      Number(c.analysisCount) < 1 ||
      Number(c.analysisCount) > 10000
        ? info(
            "The analysis count must be an integer from 1 to 10,000.",
            "A bounded declared analysis count.",
          )
        : c.multiplicity === "single-planned" && Number(c.analysisCount) > 1
          ? bad(
              "The declared count is greater than one but the strategy says one planned analysis.",
            )
          : c.multiplicity === "many-unaddressed"
            ? concern("Several analyses are declared without a multiplicity strategy.")
            : c.multiplicity === "unknown"
              ? info("The analysis-selection and multiplicity plan is unknown.")
              : ok(
                  "A strategy is declared; its adequacy and completeness require review.",
                ),
    all,
    [asa, strobe],
  ),
  define(
    "EC-16",
    "Reconcile study-design assertions",
    "Design and causality",
    "Unknown, conflicting, clustered or unsupported study descriptions.",
    ["study.study", "study.units", "study.sampling", "analysis.config.design"],
    "Design information is supplied by the student; rows cannot establish independent units, sampling or randomization.",
    "Reconcile the source protocol with both module confirmations; clustered designs need a suitable model.",
    "/statistics-lab",
    ({ s, a }) =>
      s.study === "other" || s.units === "clustered"
        ? concern(
            "An unsupported or clustered design is declared; the available simple inference does not analyze that dependence.",
          )
        : s.study === "unknown" || s.units === "unknown" || s.sampling === "unknown"
          ? info(
              "Some study-design information is unknown.",
              "Study type, independent units and sampling approach.",
            )
          : a &&
              [
                s.study !== a.config.design.study,
                s.units !== a.config.design.units,
                s.sampling !== a.config.design.sampling,
              ].some(Boolean)
            ? bad(
                "The Evidence Checker design assertions differ from those recorded by the analysis.",
              )
            : (s.study === "randomized" && s.randomAssignment === "no") ||
                (["observational", "nonrandomized"].includes(s.study) &&
                  s.randomAssignment === "yes")
              ? bad(
                  "The declared study type conflicts with the random-assignment assertion.",
                )
              : ok(
                  "Recorded design assertions agree within this limited comparison; none is independently verified.",
                ),
  ),
  define(
    "EC-17",
    "State a causal identification strategy",
    "Design and causality",
    "Causal claim with absent or contradictory identification assertions.",
    [
      "claim.category",
      "study.identification",
      "study.randomAssignment",
      "study.strategyNotes",
    ],
    "Observational causal research can be informative with appropriate identification and justified assumptions. A correlation, regression or checkbox alone is insufficient.",
    "Describe the causal contrast, allocation/identification strategy, assumptions and sensitivity analysis with an educator.",
    "/bias-explorer#causation",
    ({ c, s }) =>
      c.category !== "causal"
        ? na()
        : s.identification === "randomized" &&
            (s.randomAssignment === "no" ||
              ["observational", "nonrandomized"].includes(s.study))
          ? bad(
              "The selected random-assignment strategy conflicts with the supplied study/assignment information.",
            )
          : s.identification === "unknown" || !s.strategyNotes.trim()
            ? concern(
                "No reviewable causal identification strategy is documented. This does not make all observational causal research invalid.",
                "Identification strategy and justified assumptions.",
              )
            : info(
                "A causal strategy is asserted, including any reported random assignment. InsightLab does not verify identification, adherence or causal assumptions.",
                "External methodological review of the strategy.",
              ),
    all,
    [causal],
  ),
  define(
    "EC-18",
    "Check causal time ordering",
    "Design and causality",
    "Causal claim without asserted cause-before-outcome ordering.",
    ["claim.category", "study.temporalOrder"],
    "A proposed cause must precede its outcome; cross-sectional association alone may not resolve the sequence.",
    "Review collection dates and the proposed mechanism.",
    "/bias-explorer#causation",
    ({ c, s }) =>
      c.category !== "causal"
        ? na()
        : s.temporalOrder === "no"
          ? bad("The required causal temporal ordering is explicitly absent.")
          : s.temporalOrder === "unknown"
            ? info(
                "Cause-before-outcome ordering is unknown.",
                "Temporal ordering information.",
              )
            : ok("Temporal ordering is asserted, not independently verified."),
    all,
    [causal],
  ),
  define(
    "EC-19",
    "Investigate alternative explanations",
    "Design and causality",
    "Unreviewed or unresolved confounding, reverse causation or selection.",
    ["study.confounding", "study.reverseCausation", "study.selection"],
    "Alternative explanations can survive a strong association or a small p-value. Review does not prove their absence.",
    "Draw a plausible causal diagram; investigate measurement, confounding, reverse paths and selection.",
    "/bias-explorer#confounding",
    ({ c, s }) =>
      !["association", "causal", "difference", "prediction", "population"].includes(
        c.category,
      )
        ? na()
        : [s.confounding, s.reverseCausation, s.selection].includes("unresolved")
          ? concern("At least one alternative explanation is declared unresolved.")
          : [s.confounding, s.reverseCausation, s.selection].includes("unknown")
            ? info(
                "Some alternative explanations have not been reviewed.",
                "Confounding, reverse causation and selection considerations.",
              )
            : ok(
                "The student reports reviewing these alternatives; residual or unmeasured biases can remain.",
              ),
    all,
    [causal, strobe],
  ),
  define(
    "EC-20",
    "Limit population generalization",
    "Scope and prediction",
    "Population claim lacks target/sample documentation or probability-sampling support.",
    [
      "claim.scope",
      "claim.population",
      "source.samplePopulation",
      "source.populationFit",
      "study.sampling",
    ],
    "A larger or precise sample is not necessarily representative. Probability sampling is also an assertion needing design and nonresponse review.",
    "Compare the target with the sampling frame, inclusion process and nonresponse; explain any transport assumptions.",
    "/bias-explorer#sampling",
    ({ c, s, src }) =>
      !claimGeneralizes(c)
        ? na()
        : !c.population.trim() || !src.samplePopulation.trim()
          ? info(
              "The intended population or documented sample population is missing.",
              "Both population descriptions.",
            )
          : src.populationFit === "mismatch"
            ? concern(
                "The student documents a mismatch between the sampled and intended populations.",
              )
            : s.sampling === "convenience"
              ? concern(
                  "A convenience/selected sample is being generalized; additional selection/transport assumptions are needed.",
                )
              : s.sampling === "unknown" || src.populationFit === "unknown"
                ? info(
                    "Population fit or sampling is unknown.",
                    "Sampling frame, inclusion process and target relationship.",
                  )
                : ok(
                    "Population alignment and probability sampling are asserted; representativeness is not established from the CSV.",
                  ),
    all,
    [strobe],
  ),
  define(
    "EC-21",
    "Document source provenance",
    "Dataset suitability",
    "Missing source description or unreviewed reliability.",
    ["source.description", "source.reliability"],
    "CSV content does not establish who collected data, why, or whether measurements are reliable.",
    "Review collection protocol, source documentation, licensing, revisions and known limitations.",
    "/dataset-doctor",
    ({ src }) =>
      !src.description.trim() || src.reliability === "unknown"
        ? info(
            "Source provenance or its review is not documented.",
            "Source description and reliability-review status.",
          )
        : src.reliability === "limitations"
          ? concern(
              "Known source limitations are declared; their implications need investigation.",
            )
          : ok(
              "Source documentation is reported reviewed; this is not a credibility certification.",
            ),
  ),
  define(
    "EC-22",
    "Compare time and place coverage",
    "Scope and prediction",
    "Generalization has unknown or mismatching temporal/geographic coverage.",
    [
      "claim.scope",
      "source.timeCoverage",
      "source.geography",
      "source.temporalFit",
      "source.geographicFit",
    ],
    "Coverage of one time or place does not establish transport to another.",
    "Document the collection period, geography and the relationship to the intended scope.",
    "/dataset-doctor",
    ({ c, src }) =>
      !claimGeneralizes(c)
        ? na()
        : src.temporalFit === "mismatch" || src.geographicFit === "mismatch"
          ? concern("The student documents a time or geographic coverage mismatch.")
          : !src.timeCoverage.trim() ||
              !src.geography.trim() ||
              src.temporalFit === "unknown" ||
              src.geographicFit === "unknown"
            ? info(
                "Time/place coverage or its relationship to the claim is unknown.",
                "Coverage descriptions and structured alignment.",
              )
            : ok(
                "Time and geographic alignment are asserted; transportability is not independently verified.",
              ),
  ),
  define(
    "EC-23",
    "Account for exclusions and missingness",
    "Dataset suitability",
    "Missing, invalid or explicitly filtered analysis records.",
    ["analysis.counts", "dataset.rowsWithMissing"],
    "Excluded observations can change the estimand and selection process. Blank cells alone do not identify MCAR/MAR/MNAR.",
    "Review required-variable exclusions, filtered groups and the reasons observations are unavailable.",
    "/bias-explorer#missing",
    ({ a, d, current }) =>
      !a || !current
        ? needed()
        : a.counts.missing + a.counts.invalid + a.counts.filtered > 0
          ? concern(
              `Of ${a.counts.total} source rows, ${a.counts.included} are included; missing=${a.counts.missing}, invalid=${a.counts.invalid}, filtered=${a.counts.filtered}. The whole dataset has ${d?.rowsWithMissing} rows with at least one missing cell.`,
            )
          : ok(
              `All ${a.counts.included} rows enter this analysis; this does not rule out unrecorded/nonparticipating units.`,
            ),
  ),
  define(
    "EC-24",
    "Investigate duplicate records",
    "Dataset suitability",
    "Exact duplicate tuples are observed.",
    ["dataset.duplicates"],
    "An exact duplicate tuple may reflect repeated legitimate measurements or an error; software does not decide which.",
    "Check unit IDs, collection protocol and whether duplication changes independent-unit counts.",
    "/dataset-doctor",
    ({ d }) =>
      !d
        ? info("No dataset profile is available.")
        : d.duplicates > 0
          ? concern(
              `${d.duplicates} exact duplicate records are reported by Dataset Doctor; none is automatically treated as an error or removed.`,
            )
          : ok(
              "No exact duplicate records were reported; other forms of dependence/duplication may remain.",
            ),
  ),
  define(
    "EC-25",
    "Review potential outliers in context",
    "Dataset suitability",
    "Selected numeric variables have IQR-screen flags or unsupported screens.",
    ["dataset.outliers", "claim.variables"],
    "An IQR flag is a distributional screen, not proof of error or a removal instruction.",
    "Inspect values, units, context and sensitivity in Dataset Doctor/Studio.",
    "/bias-explorer#outlier",
    ({ d, c }) =>
      !d || !c.variables.length
        ? info("Selected variable profiles are missing.")
        : d.outliers.some(
              (o) => c.variables.includes(o.columnId) && o.count !== null && o.count > 0,
            )
          ? concern(
              "At least one selected variable has potential IQR outliers; no observations were removed.",
            )
          : d.outliers
                .filter((o) => c.variables.includes(o.columnId))
                .every((o) => o.count === null)
            ? info(
                "No supported numeric IQR screen is available for the selected variables.",
              )
            : ok(
                "No supported selected-variable IQR flags were observed; unusual or influential observations can still exist.",
              ),
  ),
  define(
    "EC-26",
    "Review precision for the question",
    "Dataset suitability",
    "Precision review is missing or explicitly inadequate.",
    ["study.precisionReviewed", "analysis.counts", "analysis.intervals"],
    "There is no universal adequate sample-size threshold. Design, variability, effect scale and required precision matter.",
    "Inspect included n, interval width and the design-specific precision needed for your research question.",
    "/statistics-lab",
    ({ s, a }) =>
      s.precisionReviewed === "no"
        ? concern(
            `Precision is declared inadequate${a ? ` for ${a.counts.included} included rows` : ""}.`,
          )
        : s.precisionReviewed === "unknown"
          ? info(
              "Precision has not been reviewed for the research question.",
              "A design- and estimand-specific precision rationale.",
            )
          : ok(
              "The student reports a precision review; no universal sample-size approval is issued.",
            ),
    all,
    [ciSource, strobe],
  ),
  define(
    "EC-27",
    "Define measurements and their limits",
    "Dataset suitability",
    "Definitions, units or measurement review missing.",
    ["source.definitions", "study.measurementReviewed"],
    "Headers and numeric codes do not establish measurement validity or the meaning of a scale.",
    "Compare the codebook, instruments, units, timing and known measurement limitations.",
    "/dataset-doctor",
    ({ src, s }) =>
      s.measurementReviewed === "no"
        ? concern("A measurement limitation is declared.")
        : !src.definitions.trim() || s.measurementReviewed === "unknown"
          ? info(
              "Variable definitions or measurement review are missing.",
              "Codebook/units and measurement limitations.",
            )
          : ok(
              "Definitions and measurement review are asserted; validity is not independently established.",
            ),
  ),
  define(
    "EC-28",
    "Bound regression extrapolation",
    "Scope and prediction",
    "Predictor target outside observed range or unknown target.",
    ["claim.predictionX", "analysis.observedXRange"],
    "A simple fitted line does not establish reliability beyond the observed predictor range; interpolation also needs model justification.",
    "Compare the target with the recorded full-data X range and investigate transport/model assumptions.",
    "/visualization-studio",
    ({ c, a, aligned }) =>
      c.category !== "prediction"
        ? na()
        : !aligned || a?.method !== "regression"
          ? needed()
          : !c.predictionX.trim() || claimNumber(c.predictionX) === null
            ? info(
                "A finite predictor target has not been supplied.",
                "Prediction X value.",
              )
            : !a.observedXRange
              ? info("The observed predictor range is unavailable.")
              : Number(c.predictionX) < a.observedXRange[0] ||
                  Number(c.predictionX) > a.observedXRange[1]
                ? concern(
                    `Target X=${c.predictionX} lies outside the observed range [${a.observedXRange.map(formatValue).join(", ")}]. No extrapolation validation is supplied.`,
                  )
                : ok(
                    "The target lies inside the observed X range; this does not establish predictive accuracy.",
                  ),
    ["regression"],
    [olsSource],
  ),
  define(
    "EC-29",
    "Distinguish fit from prediction validation",
    "Scope and prediction",
    "A predictive claim uses only training fit or asserted external validation.",
    ["claim.predictionValidation", "analysis.method"],
    "In-sample R² and coefficient inference are not out-of-sample prediction performance. This module does not compute prediction intervals or validate external metrics.",
    "Review held-out/temporal validation, leakage, calibration and error for the intended use.",
    "/statistics-lab",
    ({ c }) =>
      c.category !== "prediction"
        ? na()
        : c.predictionValidation === "training-only"
          ? concern(
              "Only the fitted/training data are supplied; predictive reliability has not been validated.",
            )
          : info(
              c.predictionValidation === "held-out"
                ? "External validation is asserted, but no held-out performance is computed or verified here."
                : "Prediction validation is not documented.",
              "Independently review validation data, protocol and performance.",
            ),
    ["regression"],
    [olsSource],
  ),
  define(
    "EC-30",
    "Separate demonstrations from empirical evidence",
    "Traceability",
    "Synthetic accepted data or demonstration mode is used for an empirical claim.",
    ["dataset.source", "claim.context", "mode"],
    "Synthetic examples illustrate reasoning; Bias Explorer experiments never enter this empirical evidence registry.",
    "Use appropriate empirical source data for real-world claims; keep demonstrations labeled.",
    "/evidence-checker",
    ({ i, c, d }) =>
      i.mode === "demonstration"
        ? info(
            "This is an isolated synthetic demonstration, not the student research registry.",
            "Empirical data for any real-world claim.",
          )
        : d?.source.kind === "synthetic" && c.context === "empirical"
          ? bad(
              "The accepted dataset is a labeled synthetic example and cannot serve as empirical evidence for a real-world claim.",
            )
          : d?.source.kind === "synthetic"
            ? ok(
                "The synthetic dataset is explicitly used for learning, not as empirical real-world evidence.",
              )
            : d
              ? ok(
                  "A local dataset is selected; local origin alone does not establish authenticity or source reliability.",
                )
              : info("No dataset source is available."),
  ),
];
function validate(input: EvaluationInput) {
  if (
    !input ||
    input.schemaVersion !== "1.0" ||
    !["research", "demonstration"].includes(input.mode) ||
    !Array.isArray(input.evidence) ||
    input.evidence.length > REGISTRY_LIMIT
  )
    throw new Error("Unsupported evidence input.");
  for (const [object, choices] of [
    [input.claim, claimChoices],
    [input.study, studyChoices],
    [input.source, sourceChoices],
  ] as const) {
    if (!object) throw new Error("Missing structured inputs.");
    for (const [key, options] of Object.entries(choices))
      if (
        !(options as readonly (readonly string[])[]).some(
          (o) => o[0] === (object as unknown as Record<string, unknown>)[key],
        )
      )
        throw new Error("Unsupported structured choice.");
    for (const value of Object.values(object))
      if (typeof value === "string" && value.length > 2000)
        throw new Error("Text exceeds the supported length.");
  }
  if (
    ![0.01, 0.05, 0.1].includes(input.claim.alpha) ||
    typeof input.claim.meaningConfirmed !== "boolean" ||
    !["none", ...all].includes(input.claim.method) ||
    !Array.isArray(input.claim.variables) ||
    input.claim.variables.length > 100 ||
    new Set(input.claim.variables).size !== input.claim.variables.length ||
    input.claim.variables.some((v) => typeof v !== "string" || v.length > 16)
  )
    throw new Error("Invalid claim settings.");
  if (
    input.dataset &&
    (input.dataset.rows < 1 ||
      input.dataset.rows > 20000 ||
      input.dataset.columns.length > 100 ||
      input.dataset.methodVersion !== "1.0")
  )
    throw new Error("Unsupported dataset profile.");
  const ids = new Set<string>();
  for (const r of input.evidence) {
    if (
      r.origin !== "computed" ||
      ids.has(r.id) ||
      !["current", "stale"].includes(r.status) ||
      !["analysis", "chart"].includes(r.kind)
    )
      throw new Error("Unsupported evidence origin or identity.");
    ids.add(r.id);
    if (r.kind === "analysis") {
      const a = r.analysis;
      if (
        !a ||
        r.chart !== null ||
        a.schemaVersion !== "1.0" ||
        a.engineVersion !== "1.0" ||
        r.datasetId !== a.provenance.datasetId ||
        a.counts.total !== a.provenance.totalRows ||
        a.counts.total > 20000 ||
        a.counts.included !== a.includedRows.length ||
        a.counts.included + a.counts.missing + a.counts.invalid + a.counts.filtered !==
          a.counts.total ||
        a.measures.length > 40 ||
        a.intervals.length > 10 ||
        Object.values(a.counts).some((v) => !Number.isInteger(v) || v < 0)
      )
        throw new Error("Invalid analysis evidence.");
    } else if (
      !r.chart ||
      r.analysis !== null ||
      r.chart.methodVersion !== "1.0" ||
      r.datasetId !== r.chart.datasetId
    )
      throw new Error("Invalid chart evidence.");
  }
  let nodes = 0;
  const finite = (v: unknown, depth = 0): void => {
    if (++nodes > 500000 || depth > 20)
      throw new Error("Evidence exceeds supported bounds.");
    if (typeof v === "number" && !Number.isFinite(v))
      throw new Error("Nonfinite evidence.");
    if (Array.isArray(v)) v.forEach((x) => finite(x, depth + 1));
    else if (v && typeof v === "object")
      Object.values(v).forEach((x) => finite(x, depth + 1));
  };
  finite(input);
}
export function evaluateEvidence(input: EvaluationInput): EvidenceEvaluation {
  validate(input);
  const c = context(input);
  const findings = evidenceRules.map((rule) => ({
    ruleId: rule.id,
    ruleVersion: rule.version,
    ...rule.check(c),
    evidenceRefs: [
      ...(c.record ? [c.record.id] : []),
      ...(c.chart ? [c.chart.id] : []),
      ...(input.dataset ? ["dataset:" + input.dataset.id] : []),
      "student:claim",
      "student:design",
      "student:source",
    ],
  }));
  if (input.claim.chartId && !c.chart) {
    const f = findings.find((f) => f.ruleId === "EC-02")!;
    if (f.status !== "inconsistent") f.status = "information";
    f.observed += " The selected optional chart revision is no longer available.";
  }
  if (c.chart) {
    const f = findings.find((f) => f.ruleId === "EC-02")!;
    if (c.chart.status !== "current" || c.chart.datasetId !== input.dataset?.id) {
      f.status = "inconsistent";
      f.observed += " The optional chart reference is stale or from another dataset.";
    } else if (c.chart.chart?.unavailable) {
      if (f.status !== "inconsistent") f.status = "information";
      f.observed += " The optional chart is unavailable: " + c.chart.chart.unavailable;
    } else if (
      !c.chart.chart?.variables.every((v) => input.claim.variables.includes(v.id))
    ) {
      if (f.status !== "inconsistent") f.status = "concern";
      f.observed +=
        " The optional chart includes variables outside the structured claim; review its scope.";
    }
  }
  return {
    schemaVersion: EVIDENCE_VERSION,
    engineVersion: EVIDENCE_VERSION,
    input: structuredClone(input),
    findings,
    unresolved: findings
      .filter((f) => ["concern", "information", "inconsistent"].includes(f.status))
      .map((f) => f.ruleId),
    limitations: [
      "Deterministic checks evaluate explicit structured selections; unrestricted text is not semantically understood.",
      "Student assertions, source reliability, causal identification and educational effectiveness are not independently verified.",
      "No score, grade, certification, causal proof, equivalence test or automatic research conclusion is generated.",
      "Current evidence is a versioned in-memory snapshot; source replacement or changed settings require a new explicit binding and evaluation.",
    ],
    reproducibility: {
      procedure:
        "Deterministic rules 1.0 over included typed snapshots and structured assertions; no random sampling, network lookup or model-generated text.",
      ruleVersions: evidenceRules.map((r) => ({ id: r.id, version: r.version })),
    },
  };
}
