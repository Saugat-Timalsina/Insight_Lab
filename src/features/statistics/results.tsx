"use client";
import { useId, useState } from "react";
import Link from "next/link";
import type { AnalysisResult, AnalysisTable, AnalysisGraphic } from "@/types/analysis";
import { ChartCanvas } from "@/features/visualization/chart-canvas";
import { formatValue, shortLabel } from "@/lib/visualization/svg";
import { methodDefinition } from "@/content/statistical-methods";
export function StatisticalTable({
  table,
  page,
  current,
}: {
  table: AnalysisTable;
  page: (id: string, offset: number) => Promise<AnalysisTable>;
  current: boolean;
}) {
  const [view, setView] = useState(table),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    id = useId();
  const move = async (offset: number) => {
    setBusy(true);
    setMessage("");
    try {
      setView(await page(table.id, offset));
    } catch {
      setMessage("This table changed. Run the current analysis to inspect it.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="stats-table-block">
      <h4 id={id}>{table.title}</h4>
      <div className="bias-table" role="region" aria-labelledby={id} tabIndex={0}>
        <table>
          <thead>
            <tr>
              {view.headers.map((h, i) => (
                <th scope="col" key={i}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {view.rows.map((row, i) => (
              <tr key={view.offset + i}>
                {row.map((v, j) => (
                  <td key={j}>
                    {v === null
                      ? "Unavailable"
                      : typeof v === "number"
                        ? formatValue(v)
                        : v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!view.rows.length && <p>No included records.</p>}
      </div>
      {view.total > 20 && (
        <div className="bias-pagination">
          <button
            disabled={!current || busy || view.offset === 0}
            onClick={() => move(Math.max(0, view.offset - 20))}
            aria-label={`Previous rows: ${table.title}`}
          >
            Previous rows
          </button>
          <span>
            {view.offset + 1}–{Math.min(view.offset + 20, view.total)} of {view.total}
          </span>
          <button
            disabled={!current || busy || view.offset + 20 >= view.total}
            onClick={() => move(view.offset + 20)}
            aria-label={`Next rows: ${table.title}`}
          >
            Next rows
          </button>
        </div>
      )}
      <p role="status" className="small-copy">
        {message}
      </p>
    </div>
  );
}
function ContingencyPlot({
  graphic,
}: {
  graphic: Extract<AnalysisGraphic, { kind: "contingency" }>;
}) {
  const id = useId(),
    w = Math.max(350, graphic.columns.length * 85 + 150),
    h = graphic.rows.length * 48 + 135,
    max = Math.max(...graphic.observed.flat());
  return (
    <div
      role="region"
      className="stats-contingency"
      tabIndex={0}
      aria-label="Observed contingency counts; scroll for all categories"
    >
      <svg
        viewBox={`0 0 ${w} ${h}`}
        width={w}
        height={h}
        role="img"
        aria-label={graphic.title}
        aria-describedby={id + "-desc"}
      >
        <title id={id + "-title"}>{graphic.title}</title>
        <desc id={id + "-desc"}>
          Cell labels give observed counts. The numerical table provides full category
          names, expected counts and row/column percentages. Shading only aids comparison.
        </desc>
        {graphic.columns.map((v, j) => (
          <text
            key={j}
            transform={`translate(${150 + j * 85 + 35},72) rotate(-25)`}
            textAnchor="start"
            fontSize="12"
          >
            {shortLabel(v, 16)}
          </text>
        ))}
        {graphic.rows.map((v, i) => (
          <g key={i}>
            <text x="135" y={112 + i * 48} textAnchor="end" fontSize="12">
              {shortLabel(v, 18)}
            </text>
            {graphic.columns.map((col, j) => {
              const n = graphic.observed[i]![j]!,
                dark = n / max > 0.55;
              return (
                <g key={j}>
                  <rect
                    x={150 + j * 85}
                    y={83 + i * 48}
                    width="82"
                    height="45"
                    fill={dark ? "#0f766e" : "#e1efeb"}
                  />
                  <text
                    x={190 + j * 85}
                    y={112 + i * 48}
                    textAnchor="middle"
                    fontSize="15"
                    fill={dark ? "white" : "#142b3b"}
                  >
                    {n}
                  </text>
                  <title>
                    {v} / {col}: {n}
                  </title>
                </g>
              );
            })}
          </g>
        ))}
      </svg>
    </div>
  );
}
export function StatisticalResults({
  result,
  current,
  page,
}: {
  result: AnalysisResult;
  current: boolean;
  page: (id: string, offset: number) => Promise<AnalysisTable>;
}) {
  const m = methodDefinition(result.method),
    key = JSON.stringify([result.provenance.datasetId, result.config]);
  return (
    <div className="stats-result" data-testid="statistical-results">
      <header>
        <p className="eyebrow">APPLIED ANALYSIS · ENGINE {result.engineVersion}</p>
        <h2>{m.name}</h2>
        <p className={current ? "stats-current" : "stats-stale"}>
          {current
            ? "Current applied results"
            : "Previous results — stale or canceled. Run to apply the current settings."}
        </p>
        <details>
          <summary>Applied configuration and provenance</summary>
          <dl className="stats-applied">
            <div>
              <dt>Dataset identity</dt>
              <dd>{result.provenance.datasetId}</dd>
            </div>
            <div>
              <dt>Variables</dt>
              <dd>{result.provenance.columns.map((c) => c.name).join(" · ")}</dd>
            </div>
            <div>
              <dt>Study design</dt>
              <dd>
                {result.config.design.study}; {result.config.design.units} units;{" "}
                {result.config.design.sampling} sampling
              </dd>
            </div>
            <div>
              <dt>Confidence / seed</dt>
              <dd>
                {result.config.confidence * 100}% / {result.config.seed}
              </dd>
            </div>
            <div>
              <dt>Pairing validation</dt>
              <dd>
                {result.provenance.pairing
                  ? `${result.provenance.pairing.sourceRowsValidated} source rows validated: ${result.provenance.pairing.format}`
                  : "Not a paired-samples analysis"}
              </dd>
            </div>
          </dl>
        </details>
      </header>
      <dl className="stats-counts">
        {Object.entries(result.counts).map(([k, v]) => (
          <div key={k}>
            <dt>
              {k === "total"
                ? "Source rows"
                : k === "included"
                  ? "Included rows"
                  : k === "missing"
                    ? "Missing required values"
                    : k === "invalid"
                      ? "Invalid numeric values"
                      : "Outside selected groups"}
            </dt>
            <dd data-testid={`analysis-count-${k}`}>{v.toLocaleString("en-US")}</dd>
          </div>
        ))}
      </dl>
      {result.unavailable && (
        <aside className="stats-unavailable" role="status">
          <strong>Analysis unavailable</strong>
          <p>{result.unavailable}</p>
        </aside>
      )}
      <p className="stats-inference" data-testid="inference-status">
        Inference: {result.inference}.
      </p>
      <dl className="bias-metrics stats-metrics">
        {result.measures.map((v) => (
          <div key={v.id}>
            <dt>{v.label}</dt>
            <dd data-testid={`analysis-value-${v.id}`}>
              {v.value.available ? (
                <>
                  {v.qualifier ?? ""}
                  {formatValue(v.value.value)}
                </>
              ) : (
                <span className="bias-unavailable">Unavailable: {v.value.reason}</span>
              )}
            </dd>
            <dd className="small-copy">{v.meaning}</dd>
          </div>
        ))}
      </dl>
      <p className="small-copy">
        Display uses five significant digits (four in scientific notation); calculations
        and exports retain full precision. A displayed p-value below 1e-14 is reported as
        a bound. Statistics use all included rows; scatterplots display at most 1,000
        deterministic points.
      </p>
      {!!result.intervals.length && (
        <div className="stats-intervals">
          <h3>Confidence intervals</h3>
          <div
            className="bias-table"
            role="region"
            aria-label="Supported confidence intervals"
            tabIndex={0}
          >
            <table>
              <thead>
                <tr>
                  <th scope="col">Estimand</th>
                  <th scope="col">Level</th>
                  <th scope="col">Lower</th>
                  <th scope="col">Upper</th>
                  <th scope="col">Method / availability</th>
                </tr>
              </thead>
              <tbody>
                {result.intervals.map((i, k) => (
                  <tr key={k}>
                    <th scope="row">{i.estimand}</th>
                    <td>{i.level * 100}%</td>
                    <td>
                      {i.bounds.available
                        ? formatValue(i.bounds.value.lower)
                        : "Unavailable"}
                    </td>
                    <td>
                      {i.bounds.available
                        ? formatValue(i.bounds.value.upper)
                        : "Unavailable"}
                    </td>
                    <td>{i.bounds.available ? i.method : i.bounds.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="small-copy">
            These are intervals for named population/model parameters, not prediction
            intervals or ranges containing a stated fraction of observations. Group-mean
            intervals are not simultaneous comparisons.
          </p>
        </div>
      )}
      <div className="bias-chart-grid stats-charts">
        {result.graphics.map((g, i) => (
          <figure className="bias-chart-card" key={i}>
            <h3>{g.kind === "chart" ? g.model.title : g.title}</h3>
            {g.kind === "chart" ? (
              g.model.plot ? (
                <ChartCanvas model={g.model} compact referenceLine={g.referenceLine} />
              ) : (
                <p>{g.model.unavailable}</p>
              )
            ) : (
              <ContingencyPlot graphic={g} />
            )}
            <figcaption className="small-copy">
              Numerical alternatives and denominators appear below. Charts describe the
              included sample, not evidence of causal effects.
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="stats-numerical">
        <h3>Numerical results and observation details</h3>
        {result.tables.map((t) => (
          <StatisticalTable key={key + t.id} table={t} page={page} current={current} />
        ))}
      </div>
      <details className="stats-diagnostics" open>
        <summary>Assumptions and diagnostics</summary>
        {result.assumptions.map((a) => (
          <div key={a.id}>
            <span className="mono">
              {a.kind === "observed"
                ? "OBSERVED IN THE DATA"
                : a.kind === "design"
                  ? "REQUIRES DESIGN KNOWLEDGE"
                  : "LIMITATION"}
            </span>
            <h4>{a.title}</h4>
            <p>{a.detail}</p>
          </div>
        ))}
        {result.warnings.map((w, i) => (
          <p key={i} className="stats-warning">
            {w}
          </p>
        ))}
        <p>
          Independence is not implied by separate rows. Passing a normality test would not
          prove a distributional assumption; this workspace does not run a normality
          certification.
        </p>
      </details>
      <div className="stats-interpretation">
        <h3>Interpret with a reason</h3>
        <div>
          <h4>1. What was calculated</h4>
          <p>{m.why}</p>
          <h4>2. Read the numerical results</h4>
          <p>
            Consider the estimate’s direction, magnitude and measurement units before its
            p-value. Statistical significance does not establish practical importance.
            Confidence intervals describe estimation uncertainty under a model; they do
            not remove sampling bias.
          </p>
          <h4>3. Check the assumptions</h4>
          <p>{m.assumptions}</p>
          <h4>4. What this cannot establish</h4>
          <ul>
            {result.limitations.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
          <h4>5. Investigate next</h4>
          <p>
            {m.alternatives} Compare the result with the study design, missing
            observations and plausible alternative explanations.
          </p>
          <p>
            <Link href="/dataset-doctor">Review data quality</Link> ·{" "}
            <Link href="/visualization-studio">Explore in Visualization Studio</Link> ·{" "}
            <Link href={`/bias-explorer#experiment-${m.bias}`}>
              Explore the related Bias Explorer lesson
            </Link>
          </p>
          <p>
            <a href={m.reference} target="_blank" rel="noreferrer">
              Statistical method reference ↗
            </a>
          </p>
          <p className="small-copy">
            Educator review is still required. These explanations support your reasoning
            and do not generate validated research conclusions.
          </p>
        </div>
      </div>
    </div>
  );
}
