import type {
  AnalysisConfig,
  AnalysisInput,
  AnalysisResult,
  PreparedAnalysis,
  AnalysisMeasure,
  AnalysisInterval,
  AnalysisTable,
  GroupSummary,
} from "@/types/analysis";
import type { Available } from "@/types/dataset";
import type { ViewCell } from "@/types/visualization";
import { available, unavailable, summarize } from "@/lib/statistics/numeric";
import { methodDefinition } from "@/content/statistical-methods";
import { validateAnalysis } from "./input";
import {
  numeric,
  val,
  meanInterval,
  correlation,
  spearman,
  regression,
  welch,
  paired,
  anova,
  chiSquare,
  ranks,
} from "./statistics";
import { analysisScatter, analysisHistogram, analysisBoxes } from "./graphics";
export const ANALYSIS_VERSION = "1.0";
export const INFERENCE_FLOOR = 1e-14;
export function inferenceGate(c: AnalysisConfig): string | null {
  const d = c.design;
  if (d.study === "unknown")
    return "Confirm the study design before inferential analysis.";
  if (d.units !== "independent")
    return "Independent units must be justified. Clustered/repeated-unit inference is not supported.";
  if (!d.measurement)
    return "Confirm that the selected measurement scales are meaningful for this method.";
  if (["pearson", "spearman", "regression"].includes(c.method) && !d.aligned)
    return "Confirm that X and Y refer to the same unit in each row.";
  if (["welch", "anova"].includes(c.method) && d.comparison !== "independent")
    return "Confirm independent groups for this comparison.";
  if (c.method === "paired" && (!d.paired || d.comparison !== "paired"))
    return "Confirm the validated within-unit pairing.";
  if (!["spearman", "chi-square"].includes(c.method) && !d.distribution)
    return "Review and justify the method’s distribution/error model before reporting model-based inference.";
  if (c.method === "anova" && !d.equalVariance)
    return "Classical ANOVA requires a justified common-variance model. No alternative test is substituted.";
  if (c.method === "regression" && !d.linear)
    return "Justify the linear, constant-variance error model after examining residuals.";
  return null;
}
export function analyze(input: AnalysisInput): PreparedAnalysis {
  validateAnalysis(input.config);
  if (
    input.version !== "1.0" ||
    !input.provenance ||
    input.provenance.inputVersion !== "1.0" ||
    input.records.length > 20000 ||
    input.records.length !== input.counts.included ||
    Object.values(input.counts).some((v) => !Number.isInteger(v) || v < 0) ||
    input.counts.total !==
      input.counts.included +
        input.counts.missing +
        input.counts.invalid +
        input.counts.filtered ||
    input.counts.total > 20000
  )
    throw new Error("Invalid bounded analysis input.");
  if (
    input.provenance.totalRows !== input.counts.total ||
    input.provenance.engineVersion !== "1.0"
  )
    throw new Error("Analysis provenance does not match the source counts/version.");
  const numericMethod = input.config.method !== "chi-square",
    needsY = ["pearson", "spearman", "regression", "paired"].includes(
      input.config.method,
    );
  if (
    numericMethod &&
    input.records.some((r) => r.x === null || (needsY && r.y === null))
  )
    throw new Error(
      "A required numerical measurement is absent from the included payload.",
    );
  const seen = new Set<number>();
  for (const r of input.records) {
    if (
      !Number.isInteger(r.row) ||
      r.row < 1 ||
      r.row > input.counts.total ||
      seen.has(r.row) ||
      [r.x, r.y].some((v) => v !== null && !Number.isFinite(v)) ||
      [r.group, r.categoryX, r.categoryY].some(
        (v) => typeof v !== "string" || v.length > 10000,
      )
    )
      throw new Error("Invalid observation payload.");
    seen.add(r.row);
  }
  const c = input.config,
    definition = methodDefinition(c.method),
    gate = inferenceGate(c),
    none = <T>(reason: string) => unavailable<T>(reason),
    fullTables: AnalysisTable[] = [];
  const result: AnalysisResult = {
    schemaVersion: ANALYSIS_VERSION,
    engineVersion: ANALYSIS_VERSION,
    method: c.method,
    config: structuredClone(c),
    provenance: structuredClone(input.provenance),
    counts: { ...input.counts },
    includedRows: input.records.map((r) => r.row),
    measures: [],
    intervals: [],
    tables: [],
    graphics: [],
    assumptions: [
      {
        id: "design",
        kind: "design",
        title: gate
          ? "Design still needs confirmation"
          : "Design supplied by the learner",
        detail:
          gate ??
          "Confirmations describe your assumptions; software cannot verify independence, randomization, representativeness or the error model from a CSV.",
      },
      {
        id: "model",
        kind: "design",
        title: "Method assumptions",
        detail: definition.assumptions,
      },
    ],
    warnings: [],
    limitations: [
      definition.limits,
      "These results support learning and method review, not validated or submission-ready research conclusions.",
      "P-values do not give the probability that a hypothesis is true. Nonsignificance does not prove absence of an effect.",
      "Intervals quantify model-based estimation uncertainty, not the probability that this fixed parameter lies in these particular bounds.",
      "Repeated analysis and multiple comparisons require a planned multiplicity strategy; no automatic adjustment across analyses is applied.",
    ],
    inference: gate
      ? "Withheld pending study-design confirmation"
      : "Conditional on the stated study and model assumptions",
    unavailable: null,
    reproducibility: {
      seed: c.seed,
      permutations: 0,
      procedure: "Deterministic full-data computation; no random sampling for statistics",
    },
  };
  if (c.design.sampling !== "probability")
    result.warnings.push(
      "A probability sample was not confirmed. Generalization beyond observed units needs external design justification; a small p-value cannot repair selection bias.",
    );
  if (c.design.study !== "randomized")
    result.warnings.push(
      "No randomized allocation was confirmed. Associations and group differences cannot establish causal effects.",
    );
  else
    result.warnings.push(
      "Reported randomization is not verified here; causal claims also require allocation, adherence, attrition and measurement review.",
    );
  if (input.counts.missing + input.counts.invalid > 0)
    result.warnings.push(
      "Only complete, valid values for this analysis are included. Missingness can bias estimates; no source row is deleted or imputed.",
    );
  const measure = (
    id: string,
    label: string,
    value: number | Available<number>,
    meaning: string,
    infer = false,
  ) => {
    let v = typeof value === "number" ? numeric(value) : value;
    if (infer && gate) v = none(gate);
    const m: AnalysisMeasure = { id, label, value: v, meaning };
    if (id.endsWith("p") && v.available && v.value < INFERENCE_FLOOR) {
      m.value = available(INFERENCE_FLOOR);
      m.qualifier = "<";
    }
    result.measures.push(m);
    return m;
  };
  const ci = (
    label: string,
    estimand: string,
    bounds: AnalysisInterval["bounds"],
    method: string,
  ) =>
    result.intervals.push({
      label,
      estimand,
      level: c.confidence,
      bounds: gate ? none(gate) : bounds,
      method,
    });
  const cell = (v: number | Available<number>, infer = false): ViewCell => {
    const a = typeof v === "number" ? numeric(v) : v;
    return infer && gate
      ? `Unavailable: ${gate}`
      : a.available
        ? a.value
        : `Unavailable: ${a.reason}`;
  };
  const addTable = (id: string, title: string, headers: string[], rows: ViewCell[][]) =>
    fullTables.push({ id, title, headers, rows, total: rows.length, offset: 0 });
  const label = (id: string) =>
    input.provenance.columns.find((v) => v.id === id)?.name ?? "Variable";
  const xs = input.records.map((r) => r.x!),
    ys = input.records.map((r) => r.y!),
    n = input.records.length;
  function groupSummaries(): GroupSummary[] {
    const map = new Map<string, number[]>();
    for (const r of input.records) {
      if (r.x === null) continue;
      const a = map.get(r.group) ?? [];
      a.push(r.x);
      map.set(r.group, a);
    }
    const order = c.groups.length ? c.groups : [...map.keys()].sort();
    return order.map((label) => {
      const values = map.get(label) ?? [];
      return { label, values, summary: summarize(values) };
    });
  }
  function showGroups(groups: GroupSummary[], intervals = false) {
    addTable(
      "group-summary",
      "Group descriptive summaries",
      ["Group", "n", "Mean", "Median", "Sample SD", "Variance", "Q1", "Q3", "Min", "Max"],
      groups.map((g) => {
        const s = g.summary;
        return [
          g.label,
          g.values.length,
          cell(s.mean),
          cell(s.median),
          cell(s.sd),
          cell(s.variance),
          cell(s.q1),
          cell(s.q3),
          cell(s.min),
          cell(s.max),
        ];
      }),
    );
    if (intervals)
      for (const g of groups) {
        let bounds: AnalysisInterval["bounds"];
        try {
          bounds = gate ? none(gate) : meanInterval(g.values, c.confidence);
        } catch (error) {
          bounds = none(
            error instanceof Error
              ? error.message
              : "This optional mean interval could not be represented reliably.",
          );
        }
        ci(
          `${g.label}: mean interval`,
          `${label(c.x)} population mean in ${g.label}`,
          bounds,
          "Individual Student-t mean interval; no simultaneous coverage adjustment",
        );
      }
    const flagged = groups.reduce(
      (total, g) =>
        total + (g.summary.outliers.available ? g.summary.outliers.value.count : 0),
      0,
    );
    result.assumptions.push({
      id: "outliers",
      kind: "observed",
      title: "Observed distribution and IQR screen",
      detail: `${flagged} observations exceed the shared IQR-screening fences where that screen is supported. No observations are removed. Inspect shape, context and influential values; this is not a normality test.`,
    });
    if (groups.some((g) => g.values.length < 5))
      result.warnings.push(
        "At least one included group has fewer than five observations. Distributional assumptions and uncertainty deserve particular scrutiny; small n does not prove invalidity or normality.",
      );
    if (groups.length > 1) {
      const sds = groups.flatMap((g) =>
          g.summary.sd.available ? [g.summary.sd.value] : [],
        ),
        min = Math.min(...sds),
        max = Math.max(...sds);
      result.assumptions.push({
        id: "variance",
        kind: "observed",
        title: "Observed group spread",
        detail: sds.length
          ? `Available group sample SD range: ${min} to ${max}. ${groups.length - sds.length} groups have unavailable sample SDs. Different sample SDs do not prove different population variances, and similar SDs do not establish homogeneity.`
          : "Sample SD is unavailable for every group; each estimate requires at least two valid observations. No finite spread range can be reported.",
      });
    }
  }
  try {
    if (!n)
      throw new Error(
        "No complete eligible observations remain for the selected variables/groups.",
      );
    measure(
      "n",
      "Included observations",
      n,
      "All included observations enter the numerical calculations; plot display is bounded separately.",
    );
    if (["pearson", "spearman", "regression", "paired"].includes(c.method)) {
      const observed = [summarize(xs), summarize(ys)];
      result.assumptions.push({
        id: "numeric-screen",
        kind: "observed",
        title: "Observed measurement variation and unusual values",
        detail:
          observed
            .map(
              (s, i) =>
                `${i === 0 ? "X" : "Y"}: n=${s.valid}; sample SD=${s.sd.available ? s.sd.value : "unavailable"}; IQR flags=${s.outliers.available ? s.outliers.value.count : "unavailable"}`,
            )
            .join(". ") +
          ". IQR flags do not establish error or influence. Inspect the plots and context; no values are removed or treated as normally distributed automatically.",
      });
    }
    if (c.method === "descriptive") {
      const groups = groupSummaries();
      showGroups(groups, true);
      const all = summarize(xs, input.counts.missing, input.counts.invalid);
      measure(
        "mean",
        "Mean",
        all.mean,
        "Arithmetic mean of the included measurement values.",
      );
      measure("median", "Median", all.median, "Type 7 median of included values.");
      measure("sd", "Sample SD", all.sd, "Sample standard deviation, denominator n−1.");
      result.graphics = [
        groups.length > 1
          ? analysisBoxes(input, groups, label(c.x))
          : analysisHistogram(input, "Observed distribution", xs, label(c.x)),
      ];
      addTable(
        "values",
        "Included measurement values",
        ["Source row", "Group", label(c.x)],
        input.records.map((r) => [r.row, r.group, r.x]),
      );
    }
    if (c.method === "pearson" || c.method === "spearman") {
      const rankX = c.method === "spearman" ? ranks(xs).rank : [],
        rankY = c.method === "spearman" ? ranks(ys).rank : [];
      if (c.method === "pearson") {
        const r = correlation(xs, ys, c.confidence);
        measure(
          "r",
          "Pearson r",
          r.r,
          "Signed linear association; compare the scatterplot, units and study design.",
        );
        measure(
          "t",
          "t statistic",
          r.t,
          "Two-sided H0: population Pearson correlation is zero under the specified model.",
          true,
        );
        measure(
          "df",
          "Degrees of freedom",
          n >= 3 ? numeric(n - 2) : none<number>("Need at least three complete pairs."),
          "Complete-pair count minus two.",
          true,
        );
        measure(
          "p",
          "Two-sided p-value",
          r.p,
          "Compatibility with the null model; not the probability the null is true.",
          true,
        );
        ci(
          "Pearson correlation interval",
          "Population Pearson correlation",
          r.ci,
          "Approximate Fisher-z interval; suitable bivariate-normal model; n≥4 and |r|<1",
        );
      } else {
        const r = spearman(xs, ys, c.seed);
        measure(
          "rho",
          "Spearman rho",
          r.rho,
          "Pearson correlation of average ranks; measures monotonic rather than exclusively linear association.",
        );
        measure(
          "p",
          "Two-sided p-value",
          r.p,
          "Null of independent, exchangeable pairings: absolute-rho permutation tail for small/medium samples; large-sample t approximation above 500 pairs.",
          true,
        );
        measure(
          "ties-x",
          "Observations in tied X ranks",
          r.tiesX,
          "Every member of a tie block receives its average rank.",
        );
        measure(
          "ties-y",
          "Observations in tied Y ranks",
          r.tiesY,
          "Ties remain tied during permutation.",
        );
        result.reproducibility = {
          seed: c.seed,
          permutations: r.permutations,
          procedure: r.procedure,
        };
        result.inference = gate ? result.inference : r.procedure;
        result.limitations.push(
          "No general Spearman confidence interval is implemented. Monte Carlo p-values have finite resampling resolution; they are not exact probabilities.",
        );
        result.graphics.push(
          analysisScatter(
            input,
            "Average ranks",
            rankX,
            rankY,
            `Rank of ${label(c.x)}`,
            `Rank of ${label(c.y)}`,
          ),
        );
      }
      result.graphics.unshift(
        analysisScatter(input, "Paired observations", xs, ys, label(c.x), label(c.y)),
      );
      addTable(
        "pairs",
        "Included aligned pairs",
        [
          "Source row",
          label(c.x),
          label(c.y),
          ...(c.method === "spearman" ? ["Average X rank", "Average Y rank"] : []),
        ],
        input.records.map((r, i) => [
          r.row,
          r.x,
          r.y,
          ...(c.method === "spearman" ? [rankX[i]!, rankY[i]!] : []),
        ]),
      );
    }
    if (c.method === "regression") {
      const r = regression(xs, ys, c.confidence);
      measure(
        "slope",
        "OLS slope",
        r.slope,
        `Change in fitted ${label(c.y)} per one unit of ${label(c.x)} within the observed X range.`,
      );
      measure(
        "intercept",
        "OLS intercept",
        r.intercept,
        "Fitted Y at X=0; it may lie outside the observed X range and have no substantive interpretation.",
      );
      measure(
        "r2",
        "R²",
        r.r2,
        "Fraction of observed Y variation described by this fitted linear model; not causal variance explained.",
      );
      measure(
        "p",
        "Slope two-sided p-value",
        r.p,
        "H0: population slope is zero, conditional on the specified error model.",
        true,
      );
      measure(
        "residual-sd",
        "Residual standard error",
        r.error,
        "Square root of SSE/(n−2); a descriptive residual scale, not a prediction interval.",
      );
      const uncertainty = (v: number) =>
        r.reliable
          ? numeric(v)
          : none<number>("Residual variation is too small for reliable inference.");
      measure(
        "slope-se",
        "Slope standard error",
        uncertainty(r.slopeSE),
        "Residual-based standard error under constant independent error variance.",
        true,
      );
      measure(
        "intercept-se",
        "Intercept standard error",
        uncertainty(r.interceptSE),
        "Residual-based intercept standard error.",
        true,
      );
      measure(
        "slope-t",
        "Slope t statistic",
        uncertainty(r.t),
        "Slope divided by its standard error; two-sided null slope zero.",
        true,
      );
      measure(
        "df",
        "Residual degrees of freedom",
        r.df,
        "n−2 fitted-model degrees of freedom.",
        true,
      );
      ci(
        "Slope interval",
        `Population linear slope of ${label(c.y)} on ${label(c.x)}`,
        r.slopeCI,
        "Student-t coefficient interval, n−2 df",
      );
      ci(
        "Intercept interval",
        "Population linear-model intercept",
        r.interceptCI,
        "Student-t coefficient interval, n−2 df",
      );
      result.graphics = [
        analysisScatter(
          input,
          "Observed Y and fitted line",
          xs,
          ys,
          label(c.x),
          label(c.y),
          { slope: r.slope, intercept: r.intercept, label: "OLS fitted line" },
        ),
        analysisScatter(
          input,
          "Residuals versus fitted values",
          r.fitted,
          r.residuals,
          "Fitted Y",
          "Residual (observed − fitted)",
          { slope: 0, intercept: 0, label: "Zero residual reference" },
        ),
      ];
      addTable(
        "fitted",
        "Fitted values and residuals",
        ["Source row", label(c.x), label(c.y), "Fitted Y", "Residual"],
        input.records.map((v, i) => [v.row, v.x, v.y, r.fitted[i]!, r.residuals[i]!]),
      );
      result.assumptions.push({
        id: "residuals",
        kind: "observed",
        title: "Inspect residual patterns",
        detail:
          "The residual plot is an observed diagnostic, not a passed/failed certification. Investigate curvature, changing spread, clusters and influential points. A normality test would not prove normal errors.",
      });
      result.warnings.push(
        `Avoid unsupported extrapolation outside the observed X range [${Math.min(...xs)}, ${Math.max(...xs)}]. No prediction intervals or causal effect estimates are generated.`,
      );
    }
    if (c.method === "welch" || c.method === "anova") {
      const groups = groupSummaries();
      showGroups(groups, c.method === "anova");
      result.graphics = [analysisBoxes(input, groups, label(c.x))];
      if (c.method === "welch") {
        const a = groups[0]!,
          b = groups[1]!;
        if (!a || !b) throw new Error("Both selected groups need eligible observations.");
        measure(
          "difference",
          "Mean difference (A − B)",
          val(a.summary.mean) - val(b.summary.mean),
          `Raw effect size in ${label(c.x)} units; A=${a.label}; B=${b.label}.`,
        );
        const r = welch(a.values, b.values, c.confidence);
        result.measures.find((m) => m.id === "difference")!.value = numeric(r.difference);
        measure(
          "se",
          "Difference standard error",
          r.se,
          "Welch standard error; no equal-variance assumption.",
          true,
        );
        measure(
          "t",
          "Welch t statistic",
          r.t,
          "Two-sided null: the two population means are equal.",
          true,
        );
        measure(
          "df",
          "Welch–Satterthwaite df",
          r.df,
          "Fractional degrees of freedom from group variances and sample sizes.",
          true,
        );
        measure(
          "p",
          "Two-sided p-value",
          r.p,
          "A small p-value does not establish a practically large or causal difference.",
          true,
        );
        ci(
          "Mean difference interval",
          `${a.label} minus ${b.label} population mean`,
          r.ci,
          "Welch–Satterthwaite Student-t interval",
        );
      } else {
        const r = anova(groups.map((g) => g.values));
        measure(
          "eta2",
          "Eta-squared (η²)",
          r.eta2,
          "Between-group SS divided by total SS in this sample; no causal interpretation.",
        );
        measure(
          "f",
          "ANOVA F statistic",
          r.f,
          "Omnibus null: all group population means are equal.",
          true,
        );
        measure(
          "df1",
          "Between-group df",
          r.df1,
          "Number of included groups minus one.",
          true,
        );
        measure("df2", "Within-group df", r.df2, "Included n minus group count.", true);
        measure(
          "p",
          "Omnibus p-value",
          r.p,
          "An omnibus result does not identify any particular differing pair.",
          true,
        );
        addTable(
          "anova",
          "ANOVA decomposition",
          ["Source", "Sum of squares", "df", "Mean square"],
          [
            ["Between groups", r.ssBetween, r.df1, r.ssBetween / r.df1],
            ["Within groups", r.ssWithin, r.df2, r.ssWithin / r.df2],
          ],
        );
        result.warnings.push(
          "No post-hoc pair comparisons are computed. Any follow-up testing needs a scientifically planned multiplicity strategy.",
        );
      }
    }
    if (c.method === "paired") {
      if (
        !input.provenance.pairing ||
        input.provenance.pairing.sourceRowsValidated !== input.counts.total ||
        input.provenance.pairing.columnId !== c.pairId ||
        input.provenance.pairing.format !== "wide-one-row-per-id"
      )
        throw new Error("Pairing IDs were not validated across the complete source.");
      const differences = xs.map((v, i) => v - ys[i]!);
      measure(
        "difference",
        "Mean paired difference (X − Y)",
        summarize(differences).mean,
        "One within-unit difference per validated unique ID.",
      );
      const r = paired(xs, ys, c.confidence);
      measure(
        "dz",
        "Cohen’s dz",
        r.dz,
        "Mean paired difference divided by sample SD of differences; direction follows X−Y.",
      );
      measure(
        "se",
        "Difference standard error",
        r.se,
        "SD of paired differences divided by sqrt(number of pairs).",
      );
      measure(
        "t",
        "Paired t statistic",
        r.t,
        "Two-sided null: the population mean within-unit difference is zero.",
        true,
      );
      measure(
        "df",
        "Degrees of freedom",
        r.df,
        "Number of complete pairs minus one.",
        true,
      );
      measure(
        "p",
        "Two-sided p-value",
        r.p,
        "Conditional on valid matching and the stated model for differences.",
        true,
      );
      ci(
        "Paired mean difference interval",
        "Population mean within-unit X−Y difference",
        r.ci,
        "Student-t interval of paired differences",
      );
      result.graphics = [
        analysisScatter(
          input,
          "Within-unit measurements",
          xs,
          ys,
          label(c.x),
          label(c.y),
        ),
        analysisHistogram(
          input,
          "Within-unit differences",
          differences,
          `${label(c.x)} − ${label(c.y)}`,
        ),
      ];
      addTable(
        "paired-values",
        "Validated complete pairs",
        ["Source row", label(c.x), label(c.y), "X − Y"],
        input.records.map((v, i) => [v.row, v.x, v.y, differences[i]!]),
      );
      addTable(
        "paired-summary",
        "Paired difference summary",
        ["Complete pairs", "Mean difference", "Sample SD of differences"],
        [[n, r.difference, cell(summarize(differences).sd)]],
      );
    }
    if (c.method === "chi-square") {
      const rowLabels = [...new Set(input.records.map((r) => r.categoryX))].sort(),
        colLabels = [...new Set(input.records.map((r) => r.categoryY))].sort();
      if (rowLabels.length > 10 || colLabels.length > 10)
        throw new Error(
          "Contingency analysis supports at most ten observed categories per variable. No categories are silently merged.",
        );
      const observed = rowLabels.map(() => colLabels.map(() => 0)),
        rm = new Map(rowLabels.map((v, i) => [v, i])),
        cm = new Map(colLabels.map((v, i) => [v, i]));
      for (const r of input.records) {
        const i = rm.get(r.categoryX)!,
          j = cm.get(r.categoryY)!;
        observed[i]![j] = observed[i]![j]! + 1;
      }
      const r = chiSquare(observed);
      measure(
        "chi",
        "Pearson χ²",
        r.stat,
        "Sum of (observed−expected)²/expected. No continuity correction.",
      );
      measure(
        "df",
        "Degrees of freedom",
        r.df,
        "(Observed row categories−1) × (observed column categories−1).",
        true,
      );
      measure(
        "p",
        "Asymptotic p-value",
        r.p,
        "Null: categorical variables are independent, conditional on the stated sampling model.",
        true,
      );
      measure(
        "cramers-v",
        "Cramer’s V",
        r.v,
        "Uncorrected sqrt(χ²/[n × min(r−1,c−1)]); descriptive association, not causation.",
      );
      addTable(
        "contingency",
        "Observed, expected and conditional percentages",
        [
          label(c.x),
          label(c.y),
          "Observed",
          "Expected under independence",
          "Row %",
          "Column %",
        ],
        rowLabels.flatMap((row, i) =>
          colLabels.map((col, j) => [
            row,
            col,
            observed[i]![j]!,
            r.expected[i]![j]!,
            (100 * observed[i]![j]!) / r.rows[i]!,
            (100 * observed[i]![j]!) / r.cols[j]!,
          ]),
        ),
      );
      result.graphics = [
        {
          kind: "contingency",
          title: "Observed contingency counts",
          rows: rowLabels,
          columns: colLabels,
          observed,
        },
      ];
      result.assumptions.push({
        id: "expected",
        kind: "observed",
        title: "Expected-count policy",
        detail: `${r.expected.flat().filter((v) => v < 5).length} of ${rowLabels.length * colLabels.length} expected cells are below 5. This conservative policy requires every expected count ≥5 for asymptotic inference.`,
      });
      if (r.sparse) {
        result.warnings.push(
          "Sparse expected counts: the asymptotic p-value is withheld. No Fisher/exact test or category merging is substituted.",
        );
        result.inference = "Withheld for sparse expected counts";
      }
    }
  } catch (error) {
    result.unavailable =
      error instanceof Error
        ? error.message
        : "This analysis could not be computed safely.";
    result.warnings.push(result.unavailable);
  }
  result.tables = fullTables.map((t) => ({ ...t, rows: t.rows.slice(0, 20) }));
  return { result, fullTables };
}
