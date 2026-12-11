import type { Analysis } from "@/lib/profiling/profile";
import { numericValue, isMissing, validDate } from "@/lib/profiling/inference";
import { histogram, summarize } from "@/lib/statistics/numeric";
import type { ColumnProfile } from "@/types/dataset";
import type {
  ChartSpec,
  PreparedChart,
  PlotData,
  ChartCounts,
  ChartNote,
  ChartModel,
  CategoryPage,
  ViewCell,
} from "@/types/visualization";
import { chartNames } from "./recommendations";
import { aggregate, boxSummary, deterministicSample, pearson } from "./statistics";
export const CHART_LIMITS = {
  scatterPoints: 1000,
  barCategories: 20,
  boxGroups: 12,
  seriesGroups: 8,
  linePoints: 1000,
  heatmapColumns: 12,
  tableRows: 20,
  categoryPage: 10,
} as const;
export class ChartError extends Error {}
function fail(message: string): never {
  throw new ChartError(message);
}
const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
function column(
  a: Analysis,
  id: string,
  kind: "numeric" | "category" | "date",
): ColumnProfile {
  const c = a.profile.columns.find((c) => c.id === id);
  if (!c) fail("Select an available variable for each required axis.");
  if (kind === "numeric" && (c!.type !== "numeric" || c!.identifier))
    fail(
      "Select a numeric measurement. Mixed entries and possible identifiers are not converted into measurements in this workspace.",
    );
  if (kind === "category" && c!.type !== "categorical" && c!.type !== "boolean")
    fail("Choose a categorical or boolean variable for categories or groups.");
  if (kind === "date" && c!.type !== "date-like")
    fail("Line charts require a validated ISO date variable, not unordered categories.");
  return c!;
}
function validate(s: ChartSpec) {
  if (!s || !Object.hasOwn(chartNames, s.kind))
    fail("Choose one of the six supported chart types.");
  if (
    !Array.isArray(s.columns) ||
    s.columns.length > 12 ||
    s.columns.some((x) => typeof x !== "string") ||
    new Set(s.columns).size !== s.columns.length
  )
    fail("Select at most 12 distinct numeric columns.");
  if (
    !Array.isArray(s.categories) ||
    s.categories.length > 20 ||
    s.categories.some((x) => typeof x !== "string" || x.length > 10000) ||
    new Set(s.categories).size !== s.categories.length
  )
    fail("Choose at most 20 distinct source categories.");
  if (
    [s.x, s.y, s.group].some((x) => typeof x !== "string" || x.length > 16) ||
    [s.title, s.xLabel, s.yLabel].some((x) => typeof x !== "string" || x.length > 120)
  )
    fail("Variable IDs or chart labels exceed the supported limits.");
  if (
    !["none", "count", "mean", "sum"].includes(s.aggregation) ||
    !["day", "month", "year"].includes(s.timeUnit)
  )
    fail("Choose a supported aggregation and calendar period.");
}
function categorySelection(a: Analysis, id: string, s: ChartSpec, limit: number) {
  const c = column(a, id, "category"),
    i = a.profile.columns.indexOf(c),
    all = a.frequencies[i]!;
  if (!s.categories.length && all.length > limit)
    fail(
      "Too many categories for a readable chart. Select an explicit subset in Category selection; no categories are silently merged or dropped.",
    );
  if (s.categories.length > limit)
    fail("The selected category count exceeds this chart's group limit.");
  const available = new Set(all.map((f) => f.value));
  if (s.categories.some((v) => !available.has(v)))
    fail(
      "A selected category is no longer available. Choose categories from the current dataset.",
    );
  return s.categories.length ? new Set(s.categories) : null;
}
function period(raw: string, unit: ChartSpec["timeUnit"]) {
  const value = raw.trim();
  const label =
    unit === "year" ? value.slice(0, 4) : unit === "month" ? value.slice(0, 7) : value;
  const iso =
    unit === "year" ? label + "-01-01" : unit === "month" ? label + "-01" : label;
  return { label, time: Date.parse(iso + "T00:00:00.000Z") };
}
function nextTime(time: number, unit: ChartSpec["timeUnit"]) {
  const d = new Date(time);
  if (unit === "day") d.setUTCDate(d.getUTCDate() + 1);
  else if (unit === "month") d.setUTCMonth(d.getUTCMonth() + 1);
  else d.setUTCFullYear(d.getUTCFullYear() + 1);
  return d.getTime();
}
export function prepareChart(a: Analysis, s: ChartSpec): PreparedChart {
  const counts: ChartCounts = {
    total: a.profile.rows,
    missing: 0,
    invalid: 0,
    filtered: 0,
    eligible: 0,
    displayed: 0,
    aggregated: 0,
  };
  const notes: ChartNote[] = [],
    summary: string[] = [];
  let plot: PlotData | null = null,
    unavailable: string | null = null,
    headers: string[] = [],
    rows: ViewCell[][] = [];
  let xLabel =
      s.xLabel || a.profile.columns.find((c) => c.id === s.x)?.name || "Variable",
    yLabel = s.yLabel || a.profile.columns.find((c) => c.id === s.y)?.name || "Value";
  const add = (id: string, status: ChartNote["status"], title: string, detail: string) =>
    notes.push({ id, status, title, detail });
  const index = (id: string) => a.profile.columns.findIndex((c) => c.id === id);
  type RecordView = { raw: string[]; row: number };
  function collect(
    required: { id: string; kind: "numeric" | "category" | "date" }[],
    categoryId = "",
    selected: Set<string> | null = null,
  ) {
    const records: RecordView[] = [];
    for (let i = 0; i < a.table.rows.length; i++) {
      const raw = a.table.rows[i]!;
      if (required.some((c) => isMissing(raw[index(c.id)]!))) {
        counts.missing++;
        continue;
      }
      if (
        required.some((c) =>
          c.kind === "numeric"
            ? numericValue(raw[index(c.id)]!) === null
            : c.kind === "date"
              ? !validDate(raw[index(c.id)]!)
              : false,
        )
      ) {
        counts.invalid++;
        continue;
      }
      if (categoryId && selected && !selected.has(raw[index(categoryId)]!)) {
        counts.filtered++;
        continue;
      }
      records.push({ raw, row: i + 1 });
    }
    counts.eligible = records.length;
    return records;
  }
  try {
    validate(s);
    if (s.kind === "heatmap") {
      if (s.columns.length < 2)
        fail("Select between 2 and 12 numeric measurements for a correlation heatmap.");
      const columns = s.columns.map((id) => column(a, id, "numeric"));
      collect(columns.map((c) => ({ id: c.id, kind: "numeric" as const })));
      const values = columns.map((c) =>
        a.table.rows.map((row) => {
          const raw = row[index(c.id)]!;
          return { missing: isMissing(raw), value: numericValue(raw) };
        }),
      );
      const cells: Extract<PlotData, { kind: "heatmap" }>["cells"] = [];
      headers = [
        "Variable X",
        "Variable Y",
        "Pearson r",
        "Complete pairs",
        "Missing pair rows",
        "Invalid pair rows",
        "Unavailable reason",
      ];
      for (let i = 0; i < columns.length; i++)
        for (let j = 0; j < columns.length; j++) {
          const x: number[] = [],
            y: number[] = [];
          let missing = 0,
            invalid = 0;
          for (let k = 0; k < a.profile.rows; k++) {
            const u = values[i]![k]!,
              v = values[j]![k]!;
            if (u.missing || v.missing) missing++;
            else if (u.value === null || v.value === null) invalid++;
            else {
              x.push(u.value);
              y.push(v.value);
            }
          }
          const r = pearson(x, y);
          cells.push({ i, j, r, n: x.length, missing, invalid });
          rows.push([
            columns[i]!.name,
            columns[j]!.name,
            r.available ? r.value : null,
            x.length,
            missing,
            invalid,
            r.available ? "" : r.reason,
          ]);
        }
      plot = {
        kind: "heatmap",
        columns: columns.map((c) => ({ id: c.id, name: c.name })),
        cells,
      };
      counts.displayed = cells.length;
      xLabel = s.xLabel || "Selected numeric measurements";
      yLabel = s.yLabel || "Selected numeric measurements";
      summary.push(
        "Each cell uses its own complete pairs; the overall eligible count is complete across all selected columns, not a shared correlation denominator.",
        "Pearson measures linear association; n < 3 or a constant paired variable is unavailable, including on the diagonal.",
      );
      add(
        "pairwise",
        "observed",
        "Pairwise denominators",
        "Use the n printed in each cell. Pairwise deletion can compare different subsets; the matrix need not be positive semidefinite.",
      );
    } else if (s.kind === "scatter") {
      column(a, s.x, "numeric");
      column(a, s.y, "numeric");
      const selected = s.group ? categorySelection(a, s.group, s, 7) : null;
      const required: { id: string; kind: "numeric" | "category" }[] = [
        { id: s.x, kind: "numeric" },
        { id: s.y, kind: "numeric" },
      ];
      if (s.group) required.push({ id: s.group, kind: "category" });
      const data = collect(required, s.group, selected).map((r) => ({
        x: numericValue(r.raw[index(s.x)]!)!,
        y: numericValue(r.raw[index(s.y)]!)!,
        group: s.group ? r.raw[index(s.group)]! : "All observations",
        row: r.row,
      }));
      if (!data.length) fail("No complete numeric pairs remain under these selections.");
      const points = deterministicSample(data, 1000),
        groups = [...new Set(data.map((p) => p.group))].sort(compare),
        r = pearson(
          data.map((p) => p.x),
          data.map((p) => p.y),
        );
      plot = {
        kind: "scatter",
        points,
        groups,
        xDomain: [Math.min(...data.map((p) => p.x)), Math.max(...data.map((p) => p.x))],
        yDomain: [Math.min(...data.map((p) => p.y)), Math.max(...data.map((p) => p.y))],
        r,
      };
      counts.displayed = points.length;
      headers = ["Source record", xLabel, yLabel, "Group"];
      rows = data.map((p) => [p.row, p.x, p.y, p.group]);
      summary.push(
        r.available
          ? "Full-data Pearson r = " +
              r.value.toPrecision(7) +
              " (n = " +
              data.length +
              ")."
          : "Pearson unavailable: " + r.reason,
      );
      if (points.length < data.length)
        add(
          "sample",
          "observed",
          "Display sample",
          `Showing ${points.length} of ${data.length} eligible pairs at deterministic evenly spaced source positions. Domains, correlation and the paginated/exported table use all eligible pairs. The display can miss unusual observations.`,
        );
      const unique = new Set(data.map((p) => JSON.stringify([p.x, p.y]))).size;
      if (unique < data.length)
        add(
          "overlap",
          "observed",
          "Overlapping coordinates",
          `${data.length - unique} pairs repeat coordinates across groups. Point opacity cannot reveal every overlap; inspect counts and distributions.`,
        );
      else
        add(
          "overlap",
          "consider",
          "Overplotting",
          "Nearby observations can overlap even without exact duplicates. Inspect the table and distributions; a sparse-looking display can hide density.",
        );
      if (s.group)
        add(
          "confounding",
          "consider",
          "Groups add context",
          "Different within-group and pooled patterns can reflect confounding or selection. Grouping does not control for all common causes.",
        );
    } else if (s.kind === "histogram") {
      column(a, s.x, "numeric");
      const records = collect([{ id: s.x, kind: "numeric" }]),
        values = records.map((r) => numericValue(r.raw[index(s.x)]!)!);
      const stats = summarize(values);
      if (!stats.mean.available) fail(stats.mean.reason);
      const bins = histogram(values, s.bins);
      if (!bins.available) fail(bins.reason);
      plot = { kind: "histogram", bins: bins.value };
      counts.displayed = bins.value.length;
      counts.aggregated = values.length;
      yLabel = s.yLabel || "Observation count";
      headers = [
        "Lower (inclusive)",
        "Upper",
        "Upper inclusive",
        "Count",
        "Proportion of eligible",
      ];
      rows = bins.value.map((b, i) => [
        b.lower,
        b.upper,
        i === bins.value.length - 1 ? "yes" : "no",
        b.count,
        b.count / values.length,
      ]);
      summary.push(
        `${bins.value.length} actual equal-width bins; ${s.bins} requested. Only the final upper boundary is included. Count sum = ${values.length}.`,
      );
      add(
        "bins",
        "consider",
        "Try another bin width",
        "Apparent peaks and gaps depend on bin boundaries and width. Compare several bin counts with the median and raw values; a bin choice is not evidence of a distinct population.",
      );
      if (bins.value.length !== s.bins)
        add(
          "edges",
          "observed",
          "Representable bin edges",
          "Constant values use one bin. Tightly spaced values can require fewer bins so every boundary remains distinct.",
        );
    } else if (s.kind === "bar") {
      column(a, s.x, "category");
      if (!["count", "mean", "sum"].includes(s.aggregation))
        fail("Choose count, mean or sum for the bar chart.");
      if (s.aggregation !== "count") column(a, s.y, "numeric");
      const selected = categorySelection(a, s.x, s, 20),
        required: { id: string; kind: "numeric" | "category" }[] = [
          { id: s.x, kind: "category" },
        ];
      if (s.aggregation !== "count") required.push({ id: s.y, kind: "numeric" });
      const records = collect(required, s.x, selected),
        groups = new Map<string, number[]>();
      for (const r of records) {
        const label = r.raw[index(s.x)]!,
          v = s.aggregation === "count" ? 1 : numericValue(r.raw[index(s.y)]!)!;
        const values = groups.get(label) ?? [];
        values.push(v);
        groups.set(label, values);
      }
      if (!groups.size)
        fail("No eligible observations remain for the selected categories.");
      const items = [...groups]
        .sort(([a], [b]) => compare(a, b))
        .map(([category, values]) => {
          const n = values.length,
            result =
              s.aggregation === "count"
                ? { available: true as const, value: n }
                : aggregate(values, s.aggregation as "mean" | "sum");
          if (!result.available) fail(result.reason);
          return { category, value: result.value, n };
        });
      plot = { kind: "bar", items };
      counts.displayed = items.length;
      counts.aggregated = records.length;
      yLabel =
        s.yLabel ||
        (s.aggregation === "count"
          ? "Observation count"
          : s.aggregation +
            " of " +
            (a.profile.columns.find((c) => c.id === s.y)?.name ?? "measurement"));
      headers = [xLabel, yLabel, "Contributing observations"];
      rows = items.map((p) => [p.category, p.value, p.n]);
      summary.push(
        "Bars use a zero baseline, including when values are negative. Raw categories preserve case and surrounding spaces.",
      );
      add(
        "baseline",
        "observed",
        "Zero-based bar axis",
        "Bar length encodes magnitude. The value axis always includes zero; truncating it could exaggerate differences.",
      );
      if (s.aggregation !== "count")
        add(
          "aggregation",
          "consider",
          "Aggregation hides variation",
          "Means and sums combine observations. Check distributions, group sizes and sampling design; pooled patterns can differ from within-group patterns.",
        );
      if (new Set(items.map((p) => p.n)).size > 1)
        add(
          "sizes",
          "observed",
          "Unequal group sample sizes",
          "The contributing counts differ between bars. A sum mixes group size and magnitude; a mean still needs uncertainty and collection context.",
        );
    } else if (s.kind === "box") {
      column(a, s.x, "numeric");
      const selected = s.group ? categorySelection(a, s.group, s, 12) : null,
        required: { id: string; kind: "numeric" | "category" }[] = [
          { id: s.x, kind: "numeric" },
        ];
      if (s.group) required.push({ id: s.group, kind: "category" });
      const records = collect(required, s.group, selected),
        groups = new Map<string, number[]>();
      for (const r of records) {
        const label = s.group ? r.raw[index(s.group)]! : "All observations",
          values = groups.get(label) ?? [];
        values.push(numericValue(r.raw[index(s.x)]!)!);
        groups.set(label, values);
      }
      const items = [...groups]
        .sort(([a], [b]) => compare(a, b))
        .map(([g, v]) => boxSummary(v, g));
      if (!items.length) fail("No eligible numeric observations remain for a box plot.");
      if (items.some((p) => !p))
        fail(
          "A group cannot be summarized at supported numeric precision. Review units.",
        );
      const boxes = items.filter((p): p is NonNullable<typeof p> => p !== null);
      plot = {
        kind: "box",
        items: boxes,
        domain: [
          Math.min(...boxes.map((b) => b.min)),
          Math.max(...boxes.map((b) => b.max)),
        ],
      };
      counts.displayed = boxes.length;
      counts.aggregated = records.length;
      yLabel =
        s.yLabel || a.profile.columns.find((c) => c.id === s.x)?.name || "Measurement";
      xLabel =
        s.xLabel ||
        (s.group
          ? (a.profile.columns.find((c) => c.id === s.group)?.name ?? "Group")
          : "Group");
      headers = [
        "Group",
        "n",
        "Minimum",
        "Q1 (Type 7)",
        "Median",
        "Q3 (Type 7)",
        "Maximum",
        "Low display whisker",
        "High display whisker",
        "Observed non-outlier low",
        "Observed non-outlier high",
        "Potential outliers",
        "Whisker policy",
      ];
      rows = boxes.map((b) => [
        b.group,
        b.n,
        b.min,
        b.q1,
        b.median,
        b.q3,
        b.max,
        b.low,
        b.high,
        b.observedLow,
        b.observedHigh,
        b.outlierCount.available ? b.outlierCount.value : null,
        b.whiskerPolicy,
      ]);
      summary.push(
        "Type 7 quartiles; 1.5 × IQR flags (n ≥ 4, IQR > 0). Whiskers may clamp to quartiles; observed extremes remain in the table.",
        "When screening is unavailable, whiskers show the observed range; read each group's policy. Up to 100 deterministic outlier dots per group are displayed; outlier counts use all eligible observations.",
      );
      add(
        "outliers",
        "consider",
        "A flag is not an error",
        "IQR flags describe unusual observations, not mistakes. Check units, context and robust summaries before making any exclusion decision.",
      );
      if (boxes.some((b) => b.low !== b.observedLow || b.high !== b.observedHigh))
        add(
          "clamped-whisker",
          "observed",
          "An interpolated quartile sets a display endpoint",
          "A Type 7 quartile lies beyond the observed non-outlier extreme in at least one group. The displayed whisker ends at that quartile boundary to avoid reversing into the box. The table separately preserves the observed extreme; outlier flags still use the full-data fences.",
        );
      if (new Set(boxes.map((p) => p.n)).size > 1)
        add(
          "sizes",
          "observed",
          "Unequal group sample sizes",
          "Boxes summarize groups with different n. Small groups can produce unstable quartiles; similar box widths do not mean equal evidence.",
        );
      if (
        boxes.some(
          (b) => b.outlierCount.available && b.outlierCount.value > b.outliers.length,
        )
      )
        add(
          "outlier-dots",
          "observed",
          "Outlier dot display cap",
          "At most 100 evenly spaced sorted outlier values are drawn per group. The summary table retains the exact full-data outlier count.",
        );
    } else if (s.kind === "line") {
      column(a, s.x, "date");
      column(a, s.y, "numeric");
      if (!["none", "mean", "sum"].includes(s.aggregation))
        fail("Choose no aggregation, mean or sum for chronological observations.");
      const selected = s.group ? categorySelection(a, s.group, s, 8) : null,
        required: { id: string; kind: "numeric" | "category" | "date" }[] = [
          { id: s.x, kind: "date" },
          { id: s.y, kind: "numeric" },
        ];
      if (s.group) required.push({ id: s.group, kind: "category" });
      const records = collect(required, s.group, selected),
        groups = new Map<string, Map<number, { label: string; values: number[] }>>();
      for (const r of records) {
        const group = s.group ? r.raw[index(s.group)]! : "All observations",
          p = period(r.raw[index(s.x)]!, s.timeUnit),
          buckets = groups.get(group) ?? new Map(),
          entry = buckets.get(p.time) ?? { label: p.label, values: [] };
        entry.values.push(numericValue(r.raw[index(s.y)]!)!);
        buckets.set(p.time, entry);
        groups.set(group, buckets);
      }
      if (!records.length) fail("No complete date and numeric observations remain.");
      const duplicate = [...groups.values()].some((b) =>
        [...b.values()].some((v) => v.values.length > 1),
      );
      if (duplicate && s.aggregation === "none")
        fail(
          "Repeated dates or calendar buckets need an explicit mean or sum. Choose an aggregation; observations will not be combined silently.",
        );
      const series = [...groups]
        .sort(([a], [b]) => compare(a, b))
        .map(([group, buckets]) => ({
          group,
          points: [...buckets]
            .sort(([a], [b]) => a - b)
            .map(([time, b], i, entries) => {
              const result =
                s.aggregation === "none"
                  ? { available: true as const, value: b.values[0]! }
                  : aggregate(b.values, s.aggregation as "mean" | "sum");
              if (!result.available) fail(result.reason);
              return {
                time,
                label: b.label,
                value: result.value,
                n: b.values.length,
                gapBefore: i > 0 && time > nextTime(entries[i - 1]![0], s.timeUnit),
              };
            }),
        }));
      const size = series.reduce((n, s) => n + s.points.length, 0);
      if (size > 1000)
        fail(
          "More than 1,000 time points remain. Choose month/year buckets with explicit mean or sum, or filter groups. No time observations were silently dropped.",
        );
      const values = series.flatMap((s) => s.points.map((p) => p.value));
      plot = {
        kind: "line",
        period: s.timeUnit,
        series,
        domain: [Math.min(...values), Math.max(...values)],
      };
      counts.displayed = size;
      counts.aggregated = s.aggregation === "none" ? 0 : records.length;
      if (size === 1)
        summary.push(
          "Only one observed period remains. A single point cannot establish a time pattern; no line segment is drawn.",
        );
      headers = ["Calendar period (UTC)", "Group", yLabel, "Contributing observations"];
      rows = series.flatMap((s) => s.points.map((p) => [p.label, s.group, p.value, p.n]));
      summary.push(
        `Chronologically sorted ${s.timeUnit} periods in UTC; aggregation: ${s.aggregation}. A line segment is broken whenever an entire calendar period is absent. No values are imputed.`,
      );
      if (series.some((s) => s.points.some((p) => p.gapBefore)))
        add(
          "gaps",
          "observed",
          "Unobserved calendar periods",
          "Some adjacent plotted periods have calendar gaps. Lines break across these gaps; missing measurements are not interpolated.",
        );
      if (s.aggregation !== "none")
        add(
          "aggregation",
          "observed",
          "Explicit time aggregation",
          "Mean or sum combines complete observations within each selected calendar period and group. Counts appear in the table; aggregation can hide changing composition.",
        );
      add(
        "time",
        "consider",
        "Time order is not a causal design",
        "A chronological pattern is descriptive. Seasonality, confounding and collection changes can produce patterns; this line is not a forecast.",
      );
    }
  } catch (error) {
    plot = null;
    unavailable =
      error instanceof ChartError
        ? error.message
        : "This chart could not be calculated safely. Review the variable and aggregation selections.";
  }
  if (counts.missing)
    add(
      "missing",
      "observed",
      "Missing selected values",
      `${counts.missing} rows have at least one blank or whitespace-only required value. Missing rows are excluded from this view; investigate whether exclusions affect representativeness.`,
    );
  if (counts.invalid)
    add(
      "invalid",
      "observed",
      "Incompatible selected values",
      `${counts.invalid} nonmissing rows could not be represented under the selected measurement policy. They are distinct from missing values.`,
    );
  if (counts.filtered)
    add(
      "filter",
      "observed",
      "Explicit category filter",
      `${counts.filtered} otherwise complete rows are outside the selected raw categories. No Other category is created. Counts classify missing, then invalid, then filtered rows.`,
    );
  if (s.kind === "scatter" || s.kind === "heatmap")
    add(
      "causation",
      "consider",
      "Correlation is not causation",
      "Common causes, selection and chance can create associations. No chart or coefficient here establishes a causal effect or scientific validity.",
    );
  const bindings =
    s.kind === "heatmap"
      ? Array.isArray(s.columns)
        ? s.columns.map((id, i) => ({ id, role: "Matrix variable " + (i + 1) }))
        : []
      : [
          { id: s.x, role: s.kind === "box" ? "Numeric measurement" : "X variable" },
          ...(["scatter", "line"].includes(s.kind) ||
          (s.kind === "bar" && s.aggregation !== "count")
            ? [{ id: s.y, role: "Y variable" }]
            : []),
          ...(s.group && ["scatter", "box", "line"].includes(s.kind)
            ? [{ id: s.group, role: "Group variable" }]
            : []),
        ];
  const variables = bindings.flatMap((binding) => {
    const c = a.profile.columns.find((c) => c.id === binding.id);
    return c ? [{ ...binding, name: c.name }] : [];
  });
  return {
    model: {
      datasetId: a.profile.id,
      sourceKind: a.profile.source.kind,
      variables,
      methodVersion: "1.0",
      spec: s,
      title:
        s.title ||
        (Object.hasOwn(chartNames, s.kind) ? chartNames[s.kind] : "Visualization"),
      xLabel,
      yLabel,
      counts,
      notes,
      summary,
      plot,
      unavailable,
    },
    headers,
    rows,
  };
}
export function chartPage(prepared: PreparedChart, offset: number): ChartModel {
  const size = 20,
    total = prepared.rows.length,
    start = Number.isFinite(offset)
      ? Math.min(
          Math.max(0, Math.floor(offset / size) * size),
          Math.max(0, Math.floor((total - 1) / size) * size),
        )
      : 0;
  return {
    ...prepared.model,
    table: {
      headers: prepared.headers,
      rows: prepared.rows.slice(start, start + size),
      offset: start,
      total,
    },
  };
}
export function categoryPage(
  a: Analysis,
  columnId: string,
  search: string,
  offset: number,
): CategoryPage {
  const c = column(a, columnId, "category"),
    all = a.frequencies[a.profile.columns.indexOf(c)]!;
  const matches = all.filter((f) =>
      f.value.toLowerCase().includes(search.slice(0, 100).toLowerCase()),
    ),
    start = Number.isFinite(offset)
      ? Math.min(
          Math.max(0, Math.floor(offset / 10) * 10),
          Math.max(0, Math.floor((matches.length - 1) / 10) * 10),
        )
      : 0;
  return {
    columnId,
    options: matches
      .slice(start, start + 10)
      .map((f) => ({ value: f.value, count: f.count })),
    offset: start,
    total: matches.length,
  };
}
