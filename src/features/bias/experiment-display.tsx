"use client";
import { useId, useState } from "react";
import type { ExperimentChart, ExperimentResult, ResultTable } from "@/types/experiments";
import { ChartCanvas } from "@/features/visualization/chart-canvas";
import { formatValue, palette } from "@/lib/visualization/svg";
export function NumericalTable({ table }: { table: ResultTable }) {
  const [offset, setOffset] = useState(0),
    id = useId(),
    rows = table.rows.slice(offset, offset + 20);
  return (
    <section className="bias-table-section">
      <h4 id={id}>{table.title}</h4>
      <div className="bias-table" role="region" aria-labelledby={id} tabIndex={0}>
        <table>
          <thead>
            <tr>
              {table.headers.map((h, i) => (
                <th key={i} scope="col">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={offset + i}>
                {row.map((v, j) => (
                  <td key={j}>
                    {v === null ? "Missing" : typeof v === "number" ? formatValue(v) : v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p>No eligible observations for this table.</p>}
      </div>
      {table.rows.length > 20 && (
        <div className="bias-pagination">
          <button
            type="button"
            disabled={offset === 0}
            onClick={() => setOffset((o) => Math.max(0, o - 20))}
            aria-label={`Previous rows: ${table.title}`}
          >
            Previous rows
          </button>
          <span>
            {offset + 1}–{Math.min(offset + 20, table.rows.length)} of {table.rows.length}
          </span>
          <button
            type="button"
            disabled={offset + 20 >= table.rows.length}
            onClick={() => setOffset((o) => o + 20)}
            aria-label={`Next rows: ${table.title}`}
          >
            Next rows
          </button>
        </div>
      )}
    </section>
  );
}
function DeliberatePlot({ chart }: { chart: ExperimentChart }) {
  const id = useId(),
    p = chart.model.plot;
  if (p?.kind !== "bar" || !chart.distortion) return null;
  const base = chart.distortion.kind === "truncated" ? chart.distortion.baseline : 0,
    max = Math.max(...p.items.map((v) => v.value)) * 1.06,
    y = (v: number) => 300 - ((v - base) / (max - base)) * 250;
  const xs = p.items.map((_, i) => 90 + i * 145);
  return (
    <div className="bias-deliberate">
      <p>
        <strong>Deliberate teaching example</strong> ·{" "}
        {chart.distortion.kind === "truncated"
          ? `Y starts at ${base}, not zero.`
          : "Nominal categories are connected without a meaningful sequence."}
      </p>
      <svg
        viewBox="0 0 500 360"
        role="img"
        aria-labelledby={id + "-title " + id + "-desc"}
      >
        <title id={id + "-title"}>{chart.model.title}</title>
        <desc id={id + "-desc"}>
          Mean Y values are labeled directly. Exact values appear in the numerical
          alternative below.
        </desc>
        <line x1="50" y1="300" x2="470" y2="300" stroke="#334155" />
        <line x1="50" y1="40" x2="50" y2="300" stroke="#334155" />
        <text x="42" y="305" textAnchor="end" fontSize="14">
          {base}
        </text>
        <text x="42" y="55" textAnchor="end" fontSize="14">
          {formatValue(max)}
        </text>
        {chart.distortion.kind === "nominal" && (
          <polyline
            points={p.items.map((v, i) => `${xs[i]},${y(v.value)}`).join(" ")}
            fill="none"
            stroke={palette[0]}
            strokeWidth="3"
          />
        )}
        {p.items.map((v, i) => (
          <g key={v.category}>
            {chart.distortion!.kind === "truncated" ? (
              <rect
                x={xs[i]! - 35}
                y={y(v.value)}
                width="70"
                height={300 - y(v.value)}
                fill={palette[0]}
              />
            ) : (
              <circle cx={xs[i]} cy={y(v.value)} r="6" fill={palette[0]} />
            )}
            <text x={xs[i]} y={y(v.value) - 12} textAnchor="middle" fontSize="16">
              {formatValue(v.value)}
            </text>
            <text x={xs[i]} y="330" textAnchor="middle" fontSize="16">
              {v.category}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
export function CausalDiagram({
  diagram,
}: {
  diagram: NonNullable<ExperimentResult["diagram"]>;
}) {
  const id = useId(),
    pos: Record<string, [number, number]> = { Z: [230, 35], X: [80, 160], Y: [380, 160] };
  return (
    <figure className="bias-diagram">
      <svg viewBox="0 0 460 200" role="img" aria-labelledby={id + "-title"}>
        <title id={id + "-title"}>{diagram.caption}</title>
        <defs>
          <marker
            id={id}
            markerWidth="8"
            markerHeight="8"
            refX="7"
            refY="4"
            orient="auto"
          >
            <path d="M 0 0 L 8 4 L 0 8 z" fill="#0f766e" />
          </marker>
        </defs>
        {diagram.edges.map(([a, b]) => {
          const [x1, y1] = pos[a]!,
            [x2, y2] = pos[b]!,
            length = Math.hypot(x2 - x1, y2 - y1),
            dx = (x2 - x1) / length,
            dy = (y2 - y1) / length;
          return (
            <line
              key={a + b}
              x1={x1 + 25 * dx}
              y1={y1 + 25 * dy}
              x2={x2 - 30 * dx}
              y2={y2 - 30 * dy}
              stroke="#0f766e"
              strokeWidth="2"
              markerEnd={`url(#${id})`}
            />
          );
        })}
        {diagram.nodes.map((n) => (
          <g key={n}>
            <circle
              cx={pos[n]![0]}
              cy={pos[n]![1]}
              r="23"
              fill="#e4f2ef"
              stroke="#0f766e"
            />
            <text
              x={pos[n]![0]}
              y={pos[n]![1] + 6}
              textAnchor="middle"
              fontSize="19"
              fill="#142b3b"
            >
              {n}
            </text>
          </g>
        ))}
      </svg>
      <figcaption>{diagram.caption}</figcaption>
    </figure>
  );
}
export function ExperimentDisplay({ result }: { result: ExperimentResult }) {
  const runKey = JSON.stringify(result.config);
  return (
    <div className="bias-results" data-testid="experiment-results">
      <dl className="bias-metrics">
        {result.metrics.map((m) => (
          <div key={m.label}>
            <dt>{m.label}</dt>
            <dd>
              {m.value.available ? (
                formatValue(m.value.value)
              ) : (
                <span className="bias-unavailable">Unavailable: {m.value.reason}</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
      <p className="small-copy">
        Numbers are rounded to five significant digits (four in scientific notation).
        Calculations and threshold decisions use full precision.
      </p>
      <ul className="bias-observations">
        {result.observations.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      <div className="bias-chart-grid">
        {result.charts.map((c, i) => (
          <figure key={i} className="bias-chart-card">
            <h4>{c.model.title}</h4>
            {!c.model.plot ? (
              <p>{c.model.unavailable}</p>
            ) : c.distortion ? (
              <DeliberatePlot chart={c} />
            ) : (
              <ChartCanvas model={c.model} compact />
            )}
            <figcaption>
              Source: synthetic teaching model. Eligible: {c.model.counts.eligible};
              missing: {c.model.counts.missing}; filtered: {c.model.counts.filtered}.
            </figcaption>
            <details>
              <summary>Numerical alternative: {c.model.title}</summary>
              <NumericalTable
                key={runKey}
                table={{
                  title: c.model.title + " values",
                  headers: c.model.table.headers,
                  rows: c.model.table.rows,
                }}
              />
            </details>
          </figure>
        ))}
      </div>
      {result.tables.map((t) => (
        <NumericalTable key={runKey + t.title} table={t} />
      ))}
    </div>
  );
}
