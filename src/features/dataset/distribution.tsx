import { useId } from "react";
import type { ColumnDetail, NumericSummary } from "@/types/dataset";
import { numberFormat, percent, shortValue } from "./format";
export function NumericDistribution({ summary }: { summary: NumericSummary }) {
  const id = useId();
  const result = summary.histogram;
  if (!result.available)
    return <p className="small-copy">Distribution unavailable: {result.reason}</p>;
  const bins = result.value,
    max = Math.max(1, ...bins.map((b) => b.count));
  return (
    <figure className="distribution">
      <figcaption>
        <strong>Numeric distribution</strong>
        <span>
          All {summary.valid.toLocaleString("en-US")} valid entries · {bins.length}{" "}
          equal-width {bins.length === 1 ? "bin" : "bins"}
        </span>
      </figcaption>
      <svg
        viewBox="0 0 600 180"
        role="img"
        aria-labelledby={id + "-title " + id + "-desc"}
      >
        <title id={id + "-title"}>Histogram of valid numeric entries</title>
        <desc id={id + "-desc"}>
          Bar heights count observations. Exact bin boundaries and counts follow in a
          table. Bins include the lower boundary; only the last includes the upper
          boundary.
        </desc>
        <text x="25" y="15" fontSize="12" fill="#475569">
          Count (max {max})
        </text>
        <line x1="25" x2="575" y1="150" y2="150" stroke="#64748B" />
        {bins.map((b, i) => (
          <g key={i}>
            <rect
              x={25 + (i * 550) / bins.length + 1}
              y={150 - (b.count / max) * 125}
              width={Math.max(1, 550 / bins.length - 2)}
              height={(b.count / max) * 125}
              fill="#0F766E"
            />
            <title>
              {numberFormat.format(b.lower)} to {numberFormat.format(b.upper)}: {b.count}
            </title>
          </g>
        ))}
        <text x="25" y="172" fontSize="12" fill="#475569">
          {numberFormat.format(bins[0]!.lower)}
        </text>
        <text x="575" y="172" fontSize="12" textAnchor="end" fill="#475569">
          {numberFormat.format(bins[bins.length - 1]!.upper)}
        </text>
      </svg>
      <details className="distribution-table">
        <summary>Bin boundaries and counts</summary>
        <div className="table-scroll">
          <table>
            <caption>Lower-inclusive bins; final upper boundary is included</caption>
            <thead>
              <tr>
                <th scope="col">Lower</th>
                <th scope="col">Upper</th>
                <th scope="col">Count</th>
              </tr>
            </thead>
            <tbody>
              {bins.map((b, i) => (
                <tr key={i}>
                  <td>{numberFormat.format(b.lower)}</td>
                  <td>{numberFormat.format(b.upper)}</td>
                  <td>{b.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
export function FrequencyView({
  detail,
  present,
  missing,
  onPage,
}: {
  detail: ColumnDetail;
  present: number;
  missing: number;
  onPage: (offset: number) => void;
}) {
  const max = Math.max(1, present);
  return (
    <section className="frequency-view">
      <h3>Raw-value frequencies</h3>
      <p className="small-copy">
        Case and spaces remain distinct. Relative frequencies use{" "}
        {present.toLocaleString("en-US")} nonmissing entries;{" "}
        {missing.toLocaleString("en-US")} missing entries are excluded.
      </p>
      {!detail.frequency.length ? (
        <p>No nonmissing categories to display.</p>
      ) : (
        <>
          <p className="small-copy">
            Categories {detail.offset + 1}–{detail.offset + detail.frequency.length} of{" "}
            {detail.totalCategories.toLocaleString("en-US")}, ordered by count. This is a
            page of categories, not a merged “Other” group.
          </p>
          <figure aria-label="Frequency chart for the current category page">
            <figcaption className="sr-only">
              Bars use a consistent 0–100% scale of nonmissing entries on every page. The
              same counts are in the table below.
            </figcaption>
            <ul className="frequency-bars">
              {detail.frequency.map((f) => (
                <li key={f.value}>
                  <span className="frequency-label" title={f.value}>
                    {shortValue(f.value, 30)}
                  </span>
                  <span className="frequency-track" aria-hidden="true">
                    <span style={{ width: (f.count / max) * 100 + "%" }} />
                  </span>
                  <span>{f.count}</span>
                </li>
              ))}
            </ul>
          </figure>
          <div
            className="table-scroll"
            tabIndex={0}
            role="region"
            aria-label="Raw category frequencies"
          >
            <table>
              <caption>Category counts and relative frequencies</caption>
              <thead>
                <tr>
                  <th scope="col">Original value</th>
                  <th scope="col">Count</th>
                  <th scope="col">Relative frequency</th>
                </tr>
              </thead>
              <tbody>
                {detail.frequency.map((f) => (
                  <tr key={f.value}>
                    <th scope="row" className="raw-cell">
                      {f.value.length > 80 ? (
                        <details>
                          <summary>{shortValue(f.value, 60)}</summary>
                          {f.value}
                        </details>
                      ) : (
                        f.value
                      )}
                    </th>
                    <td>{f.count}</td>
                    <td>{percent(f.count, present)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pagination">
            <button
              onClick={() => onPage(detail.offset - 10)}
              disabled={detail.offset === 0}
            >
              Previous categories
            </button>
            <span>
              {detail.offset + 1}–{detail.offset + detail.frequency.length}
            </span>
            <button
              onClick={() => onPage(detail.offset + 10)}
              disabled={detail.offset + detail.frequency.length >= detail.totalCategories}
            >
              Next categories
            </button>
          </div>
        </>
      )}
    </section>
  );
}
