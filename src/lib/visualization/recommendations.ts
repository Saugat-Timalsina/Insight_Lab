import type { DatasetProfile } from "@/types/dataset";
import type {
  ChartKind,
  ChartSpec,
  AnalyticalGoal,
  Recommendation,
} from "@/types/visualization";
export const chartNames: Record<ChartKind, string> = {
  scatter: "Scatterplot",
  histogram: "Histogram",
  bar: "Bar chart",
  box: "Box plot",
  line: "Line chart",
  heatmap: "Correlation heatmap",
};
export const numericColumns = (p: DatasetProfile) =>
  p.columns.filter((c) => c.type === "numeric" && !c.identifier);
export const categoryColumns = (p: DatasetProfile) =>
  p.columns.filter((c) => c.type === "categorical" || c.type === "boolean");
export function defaultSpec(p: DatasetProfile, kind: ChartKind = "scatter"): ChartSpec {
  const n = numericColumns(p),
    c = categoryColumns(p),
    date = p.columns.find((c) => c.type === "date-like");
  return {
    kind,
    x:
      (kind === "bar"
        ? (c.find((c) => !c.identifier) ?? c[0])
        : kind === "line"
          ? date
          : n[0]
      )?.id ?? "",
    y: n[kind === "scatter" ? 1 : 0]?.id ?? n[0]?.id ?? "",
    group: kind === "box" ? (c.find((c) => !c.identifier)?.id ?? "") : "",
    columns: n.slice(0, 2).map((c) => c.id),
    categories: [],
    bins: 10,
    aggregation: kind === "bar" ? "count" : "none",
    timeUnit: "day",
    title: "",
    xLabel: "",
    yLabel: "",
  };
}
const guidance: Record<ChartKind, Omit<Recommendation, "kind">> = {
  scatter: {
    why: "Two numeric measurements can be plotted as paired observations.",
    question: "How do the measurements vary together, and are there unusual pairs?",
    limitation:
      "Association alone cannot establish causation, rule out confounding, or prove a linear model fits.",
    alternatives:
      "Use grouped scatterplots for context, distributions for each variable, or a heatmap for several pairs.",
  },
  histogram: {
    why: "One numeric measurement can be counted in equal-width intervals.",
    question: "Where are values concentrated, and how much spread or skew is visible?",
    limitation:
      "Bin width can change the apparent shape; a histogram does not explain the generating process.",
    alternatives: "Compare bin counts, a box plot, and the underlying summary table.",
  },
  bar: {
    why: "Categorical labels can be compared using counts or an explicitly chosen numeric aggregate.",
    question: "Which categories are common, or how do their selected summaries differ?",
    limitation:
      "Aggregates hide within-group variation; unequal counts or means do not prove bias or a group effect.",
    alternatives:
      "Use a grouped box plot for numeric distributions and check group sample sizes.",
  },
  box: {
    why: "A numeric distribution can be summarized consistently within categorical groups.",
    question: "How do medians, middle halves and ranges differ across groups?",
    limitation:
      "Boxes hide detailed shape; IQR flags are not errors, and unequal groups can be misleading.",
    alternatives: "Compare histograms, individual observations and group counts.",
  },
  line: {
    why: "Validated ISO calendar dates provide a meaningful chronological order for a numeric measurement.",
    question:
      "How do observed measurements or explicit time aggregates change across periods?",
    limitation:
      "Connecting observations does not prove a trend, forecast, or causal effect. Missing periods are gaps.",
    alternatives:
      "Use a scatterplot of ordered observations or compare distributions across periods.",
  },
  heatmap: {
    why: "Several numeric measurements can be compared with pairwise Pearson coefficients.",
    question: "Which pairs show stronger positive or negative linear associations?",
    limitation:
      "Pairwise sample sizes can differ. Correlation misses some nonlinear patterns and cannot establish causation.",
    alternatives:
      "Inspect scatterplots and missingness for each pair before interpreting a matrix.",
  },
};
export function recommend(p: DatasetProfile, goal: AnalyticalGoal): Recommendation[] {
  const n = numericColumns(p).length,
    c = categoryColumns(p).length,
    d = p.columns.some((c) => c.type === "date-like");
  const compatible: ChartKind[] = [];
  if (n >= 2) compatible.push("scatter", "heatmap");
  if (n) compatible.push("histogram", "box");
  if (c) compatible.push("bar");
  if (n && d) compatible.push("line");
  const priority: Record<AnalyticalGoal, ChartKind[]> = {
    relationship: ["scatter", "heatmap"],
    distribution: ["histogram", "box"],
    compare: ["box", "bar"],
    frequency: ["bar"],
    time: ["line"],
    matrix: ["heatmap", "scatter"],
  };
  return [...compatible]
    .sort((a, b) => {
      const score = (k: ChartKind) => {
        const i = priority[goal].indexOf(k);
        return i < 0 ? 10 : i;
      };
      return score(a) - score(b);
    })
    .map((kind) => ({ kind, ...guidance[kind] }));
}
export const chartGuidance = (kind: ChartKind) => guidance[kind];
