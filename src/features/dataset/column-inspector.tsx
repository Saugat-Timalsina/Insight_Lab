"use client";
import { useEffect, useState } from "react";
import type {
  ColumnDetail,
  ColumnProfile,
  DatasetProfile,
  NumericSummary,
} from "@/types/dataset";
import { useDataset } from "./session-provider";
import { displayNumber, numberFormat } from "./format";
import { NumericDistribution, FrequencyView } from "./distribution";
import { DiagnosticPanel } from "./diagnostic-panel";
const metrics: [
  string,
  keyof Pick<
    NumericSummary,
    "mean" | "median" | "min" | "max" | "range" | "sd" | "q1" | "q3" | "iqr"
  >,
][] = [
  ["Mean", "mean"],
  ["Median", "median"],
  ["Minimum", "min"],
  ["Maximum", "max"],
  ["Range", "range"],
  ["Sample standard deviation", "sd"],
  ["Q1 (25th percentile)", "q1"],
  ["Q3 (75th percentile)", "q3"],
  ["Interquartile range", "iqr"],
];
export function ColumnInspector({
  profile,
  column,
}: {
  profile: DatasetProfile;
  column: ColumnProfile;
}) {
  const { column: requestColumn } = useDataset();
  const [detail, setDetail] = useState<ColumnDetail | null>(null),
    [offset, setOffset] = useState(0),
    [numericView, setNumericView] = useState(false),
    [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let current = true;
    requestColumn(column.id, offset)
      .then((value) => {
        if (current) {
          setDetail(value);
          setError(null);
        }
      })
      .catch(() => {
        if (current) setError("This column view could not load. Select it again.");
      });
    return () => {
      current = false;
    };
  }, [column.id, offset, requestColumn]);
  const summary =
    column.type === "numeric" ? column.numeric : numericView ? detail?.numeric : null;
  return (
    <section className="column-inspector" role="region" aria-labelledby="column-heading">
      <div className="inspector-heading">
        <div>
          <p className="eyebrow">COLUMN INSPECTION</p>
          <h2 id="column-heading" className="raw-heading">
            {column.name}
          </h2>
        </div>
        <span className="type-badge">{column.type}</span>
      </div>
      <p className="small-copy">
        Type inference is a suggestion. Original values and category counts are preserved.
      </p>
      <dl className="column-counts">
        <div>
          <dt>Nonmissing</dt>
          <dd>{column.present.toLocaleString("en-US")}</dd>
        </div>
        <div>
          <dt>Missing</dt>
          <dd>{column.missing.toLocaleString("en-US")}</dd>
        </div>
        <div>
          <dt>Unique raw values</dt>
          <dd>{column.unique.toLocaleString("en-US")}</dd>
        </div>
        <div>
          <dt>Most frequent count</dt>
          <dd>
            {column.present ? column.mostFrequentCount : "Unavailable"}{" "}
            <span>
              {column.present
                ? "(" +
                  column.modeTies +
                  (column.modeTies === 1 ? " mode)" : " tied modes)")
                : "(no nonmissing values)"}
            </span>
          </dd>
        </div>
      </dl>
      <details className="inference-note">
        <summary>How this type was inferred</summary>
        <p>
          Of the nonmissing entries: {column.evidence.numeric} safe numeric;{" "}
          {column.evidence.boolean} true/false; {column.evidence.date} valid ISO dates;{" "}
          {column.evidence.protected} protected number-like labels; {column.evidence.text}{" "}
          other text; {column.evidence.invalidDates} invalid calendar dates;{" "}
          {column.evidence.invalidNumbers} nonfinite numbers.
        </p>
        <p>
          Leading-zero strings and unsafe integers stay text. Only validated YYYY-MM-DD
          dates and literal true/false are recognized. Potential identifiers default to a
          categorical view.
        </p>
      </details>
      {column.type !== "numeric" && detail && detail.numeric.valid > 0 && (
        <div className="numeric-choice">
          <label>
            <input
              type="checkbox"
              checked={numericView}
              onChange={(event) => setNumericView(event.target.checked)}
            />{" "}
            Inspect compatible numeric entries only
          </label>
          <p className="small-copy">
            An explicit analytical view; incompatible/protected entries are excluded from
            these summaries. Raw data do not change. Identifiers may not be meaningful
            measurements.
          </p>
        </div>
      )}
      {summary && (
        <section className="numeric-summary">
          <h3>Numeric summary</h3>
          <p className="small-copy">
            Valid n = {summary.valid}; missing = {summary.missing}; incompatible/protected
            = {summary.invalid}. Calculated from all compatible values. Display rounded to
            seven significant digits.
          </p>
          <dl className="numeric-grid">
            {metrics.map(([name, key]) => (
              <div key={key}>
                <dt>{name}</dt>
                <dd>{displayNumber(summary[key])}</dd>
                {!summary[key].available && <p>{summary[key].reason}</p>}
              </div>
            ))}
          </dl>
          <p className="outlier-note">
            <strong>Potential outliers: </strong>
            {summary.outliers.available
              ? summary.outliers.value.count +
                " outside fences [" +
                numberFormat.format(summary.outliers.value.lowerFence) +
                ", " +
                numberFormat.format(summary.outliers.value.upperFence) +
                "]."
              : summary.outliers.reason}{" "}
            Nothing is automatically removed.
          </p>
          <NumericDistribution summary={summary} />
        </section>
      )}
      {error && <p role="alert">{error}</p>}
      {!detail && !error && <p role="status">Loading column details…</p>}
      {detail &&
        (column.type === "numeric" ? (
          <details className="raw-frequency-disclosure">
            <summary>Inspect raw-value frequencies</summary>
            <FrequencyView
              detail={detail}
              present={column.present}
              missing={column.missing}
              onPage={setOffset}
            />
          </details>
        ) : (
          <FrequencyView
            detail={detail}
            present={column.present}
            missing={column.missing}
            onPage={setOffset}
          />
        ))}
      <DiagnosticPanel
        title="Questions about this column"
        items={profile.diagnostics.filter((d) => d.columnId === column.id)}
      />
    </section>
  );
}
