export const claimChoices = {
  category: [
    ["descriptive", "Describe observations"],
    ["association", "Association"],
    ["difference", "Group difference"],
    ["prediction", "Prediction"],
    ["causal", "Causal effect"],
    ["population", "Population generalization"],
  ],
  direction: [
    ["unspecified", "Not specified"],
    ["positive", "Positive / greater than zero"],
    ["negative", "Negative / less than zero"],
    ["nonzero", "Some relationship or difference"],
    ["zero", "Exactly no relationship or difference"],
  ],
  scope: [
    ["sample", "Included sample"],
    ["population", "Intended population"],
    ["other-setting", "Other time, place or setting"],
  ],
  context: [
    ["learning", "Learning with illustrative data"],
    ["empirical", "Real-world empirical claim"],
  ],
  groupConclusion: [
    ["overall", "Overall result"],
    ["selected-contrast", "The displayed selected contrast"],
    ["specific-pair", "Specific pair from an omnibus ANOVA"],
    ["subgroup", "A particular subgroup"],
  ],
  contrastMatches: [
    ["unknown", "Not checked"],
    ["yes", "Matches the displayed group/measurement order"],
    ["no", "Different order or groups"],
  ],
  pMeaning: [
    ["unknown", "Not stated"],
    ["model-tail", "Tail probability under the specified null model"],
    ["hypothesis-probability", "Probability the null hypothesis is true"],
    ["chance-only", "Probability the result is due only to chance"],
  ],
  nullMeaning: [
    ["unknown", "Not stated"],
    ["uncertain", "Does not resolve whether an effect is absent"],
    ["proves-none", "Proves there is no effect"],
  ],
  ciMeaning: [
    ["unknown", "Not stated"],
    ["coverage", "Procedure coverage over repeated samples under the model"],
    ["parameter-probability", "Probability this fixed parameter lies in these bounds"],
    ["observation-range", "Range containing the stated percent of observations"],
  ],
  importance: [
    ["unknown", "Not reviewed"],
    ["context", "A context-specific magnitude matters"],
    ["p-only", "A small p-value establishes importance"],
  ],
  multiplicity: [
    ["unknown", "Not documented"],
    ["single-planned", "One planned analysis"],
    ["many-unaddressed", "Several analyses without a strategy"],
    ["plan-described", "A planned multiplicity strategy is documented elsewhere"],
  ],
  predictionValidation: [
    ["unknown", "Not documented"],
    ["training-only", "Only the fitted/training data"],
    ["held-out", "Separate validation is asserted; review it externally"],
  ],
} as const;
export const studyChoices = {
  study: [
    ["unknown", "Unknown"],
    ["observational", "Observational"],
    ["randomized", "Randomized experiment (student assertion)"],
    ["nonrandomized", "Nonrandomized intervention"],
    ["other", "Other / unsupported design"],
  ],
  sampling: [
    ["unknown", "Unknown"],
    ["probability", "Probability sampling (student assertion)"],
    ["convenience", "Convenience / selected sample"],
  ],
  units: [
    ["unknown", "Unknown"],
    ["independent", "Independent units (student assertion)"],
    ["clustered", "Clustered or repeated units"],
  ],
  randomAssignment: [
    ["unknown", "Unknown"],
    ["yes", "Yes, asserted by the student"],
    ["no", "No"],
  ],
  temporalOrder: [
    ["unknown", "Unknown"],
    ["yes", "Cause precedes outcome (asserted)"],
    ["no", "Required ordering is absent"],
  ],
  identification: [
    ["unknown", "Not specified"],
    ["randomized", "Random assignment strategy"],
    ["observational", "Observational identification strategy"],
  ],
  confounding: [
    ["unknown", "Not reviewed"],
    ["reviewed", "Considered, with justification to review"],
    ["unresolved", "A known concern remains"],
  ],
  reverseCausation: [
    ["unknown", "Not reviewed"],
    ["reviewed", "Considered, with justification to review"],
    ["unresolved", "A known concern remains"],
  ],
  selection: [
    ["unknown", "Not reviewed"],
    ["reviewed", "Considered, with justification to review"],
    ["unresolved", "A known concern remains"],
  ],
  precisionReviewed: [
    ["unknown", "Not reviewed"],
    ["yes", "I reviewed precision for this research question"],
    ["no", "Precision is inadequate for my question"],
  ],
  measurementReviewed: [
    ["unknown", "Not reviewed"],
    ["yes", "I reviewed definitions, units and measurement limitations"],
    ["no", "A measurement limitation remains"],
  ],
} as const;
export const sourceChoices = {
  reliability: [
    ["unknown", "Not documented"],
    ["reviewed", "Source documentation reviewed (student assertion)"],
    ["limitations", "Known source limitations"],
  ],
  populationFit: [
    ["unknown", "Not compared"],
    ["aligned", "Sample/target relationship justified by the student"],
    ["mismatch", "Documented population mismatch"],
  ],
  temporalFit: [
    ["unknown", "Not compared"],
    ["aligned", "Time coverage is aligned (student assertion)"],
    ["mismatch", "Time coverage differs"],
  ],
  geographicFit: [
    ["unknown", "Not compared"],
    ["aligned", "Geographic coverage is aligned (student assertion)"],
    ["mismatch", "Geographic coverage differs"],
  ],
} as const;
export const findingLabels = {
  consistent: "Consistent with available evidence",
  concern: "Potential concern",
  information: "Additional information required",
  inconsistent: "Inconsistent with available evidence",
  "not-applicable": "Not applicable",
} as const;
