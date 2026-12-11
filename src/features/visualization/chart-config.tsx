"use client";
import type { DatasetProfile } from "@/types/dataset";
import type { ChartKind, ChartSpec } from "@/types/visualization";
import {
  chartNames,
  defaultSpec,
  numericColumns,
  categoryColumns,
} from "@/lib/visualization/recommendations";
import { CategoryPicker } from "./category-picker";
export function ChartConfig({
  profile,
  draft,
  onChange,
  onBuild,
  onReset,
}: {
  profile: DatasetProfile;
  draft: ChartSpec;
  onChange: (s: ChartSpec) => void;
  onBuild: () => void;
  onReset: () => void;
}) {
  const numeric = numericColumns(profile),
    categorical = categoryColumns(profile),
    dates = profile.columns.filter((c) => c.type === "date-like"),
    k = draft.kind;
  const change = <K extends keyof ChartSpec>(key: K, value: ChartSpec[K]) =>
    onChange({
      ...draft,
      [key]: value,
      ...(key === "group" || key === "x" ? { categories: [] } : {}),
    });
  const categoryId =
    k === "bar" ? draft.x : ["scatter", "box", "line"].includes(k) ? draft.group : "";
  const select = (
    label: string,
    key: "x" | "y" | "group",
    options: typeof numeric,
    optional = false,
  ) => (
    <label>
      {label}
      <select value={draft[key]} onChange={(e) => change(key, e.target.value)}>
        <option value="">{optional ? "No grouping" : "Select a variable"}</option>
        {options.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
            {c.identifier ? " (possible ID)" : ""}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <form
      className="chart-config"
      onSubmit={(e) => {
        e.preventDefault();
        onBuild();
      }}
    >
      <div className="config-heading">
        <div>
          <p className="eyebrow">MAKE A DELIBERATE CHOICE</p>
          <h2>Chart settings</h2>
        </div>
        <button type="button" className="text-button" onClick={onReset}>
          Reset settings
        </button>
      </div>
      <label>
        Chart type
        <select
          value={k}
          onChange={(e) => onChange(defaultSpec(profile, e.target.value as ChartKind))}
        >
          {Object.entries(chartNames).map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      {k === "heatmap" ? (
        <fieldset className="numeric-options">
          <legend>Numeric variables (2–12)</legend>
          {numeric.map((c) => (
            <label key={c.id}>
              <input
                type="checkbox"
                checked={draft.columns.includes(c.id)}
                disabled={!draft.columns.includes(c.id) && draft.columns.length >= 12}
                onChange={(e) =>
                  change(
                    "columns",
                    e.target.checked
                      ? [...draft.columns, c.id]
                      : draft.columns.filter((id) => id !== c.id),
                  )
                }
              />
              {c.name}
            </label>
          ))}
        </fieldset>
      ) : (
        <>
          {select(
            k === "box"
              ? "Numeric measurement"
              : k === "histogram"
                ? "Numeric variable"
                : k === "bar"
                  ? "Category variable"
                  : "X variable",
            "x",
            k === "bar" ? categorical : k === "line" ? dates : numeric,
          )}
          {(k === "scatter" ||
            k === "line" ||
            (k === "bar" && draft.aggregation !== "count")) &&
            select("Y variable", "y", numeric)}
          {["scatter", "box", "line"].includes(k) &&
            select("Group variable (optional)", "group", categorical, true)}
        </>
      )}
      {k === "histogram" && (
        <label>
          Histogram bins
          <input
            type="number"
            min={1}
            max={50}
            step={1}
            required
            value={draft.bins}
            onChange={(e) => change("bins", Number(e.target.value))}
          />
          <small>
            1–50 equal-width bins; constants or limited precision may reduce the actual
            count.
          </small>
        </label>
      )}
      {(k === "bar" || k === "line") && (
        <label>
          Aggregation
          <select
            value={draft.aggregation}
            onChange={(e) =>
              change("aggregation", e.target.value as ChartSpec["aggregation"])
            }
          >
            {k === "bar" ? (
              <option value="count">Count observations</option>
            ) : (
              <option value="none">None (one value per period/group)</option>
            )}
            <option value="mean">Mean of numeric values</option>
            <option value="sum">Sum of numeric values</option>
          </select>
        </label>
      )}
      {k === "line" && (
        <label>
          Calendar period
          <select
            value={draft.timeUnit}
            onChange={(e) => change("timeUnit", e.target.value as ChartSpec["timeUnit"])}
          >
            <option value="day">Day (UTC)</option>
            <option value="month">Month (UTC)</option>
            <option value="year">Year (UTC)</option>
          </select>
          <small>
            Repeated periods require an explicit mean or sum. Missing periods remain gaps.
          </small>
        </label>
      )}
      {categoryId && (
        <CategoryPicker
          key={categoryId}
          columnId={categoryId}
          selected={draft.categories}
          limit={k === "bar" ? 20 : k === "box" ? 12 : k === "scatter" ? 7 : 8}
          onChange={(values) => change("categories", values)}
        />
      )}
      <details className="label-settings">
        <summary>Title and axis labels</summary>
        <label>
          Chart title
          <input
            maxLength={120}
            value={draft.title}
            onChange={(e) => change("title", e.target.value)}
            placeholder={chartNames[k]}
          />
        </label>
        <label>
          X axis label (include units)
          <input
            maxLength={120}
            value={draft.xLabel}
            onChange={(e) => change("xLabel", e.target.value)}
          />
        </label>
        <label>
          Y axis label (include units)
          <input
            maxLength={120}
            value={draft.yLabel}
            onChange={(e) => change("yLabel", e.target.value)}
          />
        </label>
      </details>
      <p className="small-copy">
        Only inferred numeric measurements appear in numeric selectors. Mixed entries,
        unknown columns and possible identifiers need source/codebook review; they are not
        silently coerced.
      </p>
      <button type="submit" className="button button-primary">
        Build chart
      </button>
    </form>
  );
}
