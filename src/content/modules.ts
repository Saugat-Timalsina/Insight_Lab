export const modules = [
  {
    slug: "dataset-doctor",
    status: "available",
    name: "Dataset Doctor",
    number: "01",
    icon: "table",
    phase: "Phase 2",
    eyebrow: "Understand your starting point",
    description: "Get to know the data before asking it for answers.",
    detail:
      "A dataset is a record of decisions: what was measured, who was included, and what was left out. Dataset Doctor helps you inspect those decisions without changing your source data.",
    outcomes: [
      "Inspect missing values, duplicates, and column types.",
      "Explore distributions and descriptive statistics.",
      "Decide whether an unusual value needs attention.",
    ],
    question: "If a value is missing, what might its absence tell you?",
    boundary:
      "Dataset Doctor is available. Your data are processed locally and never cleaned or deleted automatically.",
  },
  {
    slug: "statistics-lab",
    status: "available",
    name: "Statistics Lab",
    number: "02",
    icon: "function",
    phase: "Phase 5",
    eyebrow: "Choose methods with a reason",
    description: "Connect your research question to an appropriate method.",
    detail:
      "A statistical method is useful when it fits the question, the variables, and the study design. Statistics Lab guides those choices and makes assumptions, uncertainty and limitations visible.",
    outcomes: [
      "Distinguish descriptions, relationships, and group comparisons.",
      "Consider variable types and study design.",
      "Understand assumptions, uncertainty, and limitations.",
    ],
    question: "What would you need to know before comparing two groups?",
    boundary:
      "Eight analysis methods and supported confidence intervals are available, with explicit study-design confirmation, reference-validated calculations, diagnostics and local exports. Recommendations are not methodological approval.",
  },
  {
    slug: "visualization-studio",
    status: "available",
    name: "Visualization Studio",
    number: "03",
    icon: "chart",
    phase: "Phase 3",
    eyebrow: "Make patterns understandable",
    description: "Build charts that help you see—and explain—what matters.",
    detail:
      "A good chart makes a question easier to investigate. Visualization Studio connects variable choices, meaningful scales, and accessible explanations in one workspace.",
    outcomes: [
      "Explore scatterplots, histograms, bars, boxes, lines, and heatmaps.",
      "Choose labels, units, and appropriate scales.",
      "Inspect sample sizes, exclusions, and equivalent tables.",
    ],
    question: "Would a different scale change the story your chart seems to tell?",
    boundary:
      "Visualization Studio is available with six chart types, explainable guidance, explicit exclusions and local exports. The homepage graphic remains a labeled concept illustration.",
  },
  {
    slug: "bias-explorer",
    status: "available",
    name: "Bias Explorer",
    number: "04",
    icon: "branch",
    phase: "Phase 4",
    eyebrow: "Challenge the obvious explanation",
    description: "Change the conditions. See how the conclusion changes.",
    detail:
      "Patterns can be convincing and still mislead. Bias Explorer uses eight clearly labeled synthetic experiments to make hidden assumptions easier to notice.",
    outcomes: [
      "Compare grouped and combined results in Simpson’s paradox.",
      "Distinguish observed association from a modeled intervention.",
      "See why a larger sample can still be unrepresentative.",
    ],
    question: "Who is missing from your sample, and why might that matter?",
    boundary:
      "Eight local, reproducible experiments are available with predictions, controls, numerical alternatives and reflection prompts. Synthetic models do not constitute real-world causal evidence.",
  },
  {
    slug: "evidence-checker",
    status: "available",
    name: "Evidence Checker",
    number: "05",
    icon: "evidence",
    phase: "Phase 6",
    eyebrow: "Give every claim a foundation",
    description: "Look for the distance between what you found and what you claim.",
    detail:
      "A defensible conclusion connects a question, a method, and evidence. Evidence Checker offers explainable prompts to help students inspect those connections.",
    outcomes: [
      "Connect claims to the analysis that supports them.",
      "Reflect on population fit and alternative explanations.",
      "Inspect structured causal claims and their limitations.",
    ],
    question: "What evidence would make you reconsider your conclusion?",
    boundary:
      "Structured claims, actual computed evidence, 30 versioned reasoning rules, traceability, demonstrations and local reports are available. Findings are scoped prompts, not scientific certification.",
  },
  {
    slug: "research-readiness",
    status: "available",
    name: "Research Readiness",
    number: "06",
    icon: "checklist",
    phase: "Phase 7",
    eyebrow: "Prepare to explain your thinking",
    description: "Reflect on your research, from the question to the caveats.",
    detail:
      "Readiness is more than a finished chart. This guided self-assessment helps you review the reasoning behind your project and choose useful next steps.",
    outcomes: [
      "Review question, data, methods, charts, and conclusions.",
      "Document limitations, ethics, and communication choices.",
      "Download a transparent report of your responses and next steps.",
    ],
    question: "Could someone else understand both your conclusion and its limits?",
    boundary:
      "A session project, 24 versioned criteria, linked evidence, action plan, journal, presentation prompts, isolated synthetic project and local reports/manifest are available. This self-assessment does not certify validity or provide an official grade.",
  },
] as const;
export type LabModule = (typeof modules)[number];
