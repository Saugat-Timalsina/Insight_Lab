"use client";
import { useEffect, useLayoutEffect, useState, useRef } from "react";
import Link from "next/link";
import { WorkspaceGuide } from "@/components/education/workspace-guide";
import { useEvidenceSession } from "@/features/evidence/session-provider";
import { useDataset } from "@/features/dataset/session-provider";
import { DatasetUpload } from "@/features/dataset/upload";
import type { DatasetProfile } from "@/types/dataset";
import type { ChartSpec, ChartModel, AnalyticalGoal } from "@/types/visualization";
import {
  chartNames,
  defaultSpec,
  recommend,
  chartGuidance,
} from "@/lib/visualization/recommendations";
import { formatValue, shortLabel } from "@/lib/visualization/svg";
import { ChartConfig } from "./chart-config";
import { ChartCanvas } from "./chart-canvas";
import { ChartExports } from "./chart-exports";
function Workspace({ profile }: { profile: DatasetProfile }) {
  const { chart } = useDataset();
  const { publishChart, invalidate } = useEvidenceSession();
  const published = useRef("");
  const initial = () =>
    defaultSpec(profile, recommend(profile, "relationship")[0]?.kind ?? "bar");
  const [draft, setDraft] = useState<ChartSpec>(initial),
    [applied, setApplied] = useState<ChartSpec>(initial),
    [offset, setOffset] = useState(0),
    [revision, setRevision] = useState(0),
    [goal, setGoal] = useState<AnalyticalGoal>("relationship"),
    [selected, setSelected] = useState<number | null>(null),
    [result, setResult] = useState<{
      key: string;
      model: ChartModel | null;
      error: string | null;
    }>({ key: "", model: null, error: null });
  const draftKey = JSON.stringify(draft);
  const latestDraft = useRef(draftKey);
  useLayoutEffect(() => {
    latestDraft.current = draftKey;
  }, [draftKey]);
  const key = JSON.stringify([applied, offset, revision]),
    dirty = JSON.stringify(draft) !== JSON.stringify(applied),
    busy = result.key !== key,
    model = result.model;
  useEffect(() => {
    let current = true;
    chart(applied, offset)
      .then((model) => {
        if (current && model.datasetId === profile.id) {
          setResult({ key, model, error: null });
          const runKey = JSON.stringify([applied, revision]);
          if (
            offset === 0 &&
            published.current !== runKey &&
            latestDraft.current === JSON.stringify(applied)
          ) {
            published.current = runKey;
            publishChart(model);
          }
        }
      })
      .catch(() => {
        if (current)
          setResult({
            key,
            model: null,
            error:
              "The chart request could not finish. Try Build chart again or reload the dataset.",
          });
      });
    return () => {
      current = false;
    };
  }, [chart, applied, offset, key, profile.id, revision, publishChart]);
  function build(spec = draft) {
    invalidate("chart", "A new chart was requested.");
    setRevision((v) => v + 1);
    setApplied({ ...spec });
    setOffset(0);
    setSelected(null);
  }
  const recommendations = recommend(profile, goal),
    guidance = chartGuidance(applied.kind);
  return (
    <div className="studio-workspace">
      <section
        className="studio-dataset"
        role="region"
        aria-label="Visualization dataset"
      >
        <div>
          <p className="eyebrow">
            {profile.source.kind === "synthetic"
              ? "SYNTHETIC EXAMPLE · FICTIONAL OBSERVATIONS"
              : "LOCAL DATASET · SESSION ONLY"}
          </p>
          <h2>{profile.name}</h2>
        </div>
        <p>
          <strong>{profile.rows.toLocaleString("en-US")}</strong> source rows ·{" "}
          <strong>{profile.columnCount}</strong> columns ·{" "}
          <Link href="/dataset-doctor">Review in Dataset Doctor</Link> ·{" "}
          <Link href="/evidence-checker">Trace chart evidence</Link>
        </p>
        <p className="small-copy">
          One accepted dataset, shared without reparsing. Refresh clears the session.
          Failed or canceled replacements keep the accepted dataset and chart.
        </p>
      </section>
      <section
        className="recommendation-panel"
        role="region"
        aria-labelledby="recommendations-title"
      >
        <div>
          <p className="eyebrow">START WITH A QUESTION</p>
          <h2 id="recommendations-title">Choose a useful view.</h2>
          <label>
            Analytical goal
            <select
              value={goal}
              onChange={(e) => setGoal(e.target.value as AnalyticalGoal)}
            >
              <option value="relationship">Explore a relationship</option>
              <option value="distribution">Understand a distribution</option>
              <option value="compare">Compare groups</option>
              <option value="frequency">Count categories</option>
              <option value="time">Explore change over time</option>
              <option value="matrix">Compare several associations</option>
            </select>
          </label>
        </div>
        <details className="method-details">
          <summary>Suggested charts and their limits</summary>
          <div className="recommendation-cards">
            {recommendations.slice(0, 3).map((r) => (
              <article key={r.kind}>
                <h3>{chartNames[r.kind]}</h3>
                <p>{r.why}</p>
                <p className="small-copy">Try asking: {r.question}</p>
                <details>
                  <summary>Limits and alternatives</summary>
                  <p>{r.limitation}</p>
                  <p>{r.alternatives}</p>
                </details>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    const s = defaultSpec(profile, r.kind);
                    setDraft(s);
                    build(s);
                  }}
                >
                  Use {chartNames[r.kind]}
                </button>
              </article>
            ))}
            {!recommendations.length && (
              <p>
                No compatible measurements or categories were inferred. Review the source
                and codebook in Dataset Doctor.
              </p>
            )}
          </div>
        </details>
        <p className="small-copy">
          Suggestions use your goal and available inferred variable types. They are
          starting points, not judgments; your question may require variables or a study
          design absent from this dataset.
        </p>
      </section>
      <div className="studio-layout">
        <ChartConfig
          profile={profile}
          draft={draft}
          onChange={(spec) => {
            invalidate(
              "chart",
              "Visualization settings changed; rebuild and reselect evidence.",
            );
            setDraft(spec);
          }}
          onBuild={() => build()}
          onReset={() => {
            const s = initial();
            setDraft(s);
            build(s);
          }}
        />
        <div className="studio-results">
          <section className="chart-result" role="region" aria-labelledby="chart-title">
            <div className="chart-result-heading">
              <p className="eyebrow">OBSERVE, THEN INTERPRET</p>
              <h2 id="chart-title">{model?.title ?? chartNames[applied.kind]}</h2>
            </div>
            <p role="status" data-testid="chart-status">
              {busy
                ? "Building the full-data view…"
                : (result.error ??
                  model?.unavailable ??
                  (dirty
                    ? "Settings changed. Build chart to apply them; the previous chart is shown."
                    : "Chart ready. Source values are unchanged."))}
            </p>
            {model?.unavailable && (
              <div className="chart-unavailable">
                <h3>This view needs a decision.</h3>
                <p>{model.unavailable}</p>
              </div>
            )}
            {model?.plot && (
              <>
                <dl className="chart-counts">
                  {(
                    [
                      ["Source rows", "total"],
                      [
                        applied.kind === "heatmap"
                          ? "Complete across selected"
                          : "Eligible observations",
                        "eligible",
                      ],
                      ["Missing selected values", "missing"],
                      ["Invalid selected values", "invalid"],
                      ["Filtered complete rows", "filtered"],
                      ["Displayed marks", "displayed"],
                      ["Rows entering aggregates", "aggregated"],
                    ] as const
                  ).map(([label, k]) => (
                    <div key={k}>
                      <dt>{label}</dt>
                      <dd data-testid={"chart-count-" + k}>
                        {model.counts[k].toLocaleString("en-US")}
                      </dd>
                    </div>
                  ))}
                </dl>
                {model.plot.kind === "scatter" &&
                  model.counts.displayed < model.counts.eligible && (
                    <p className="display-sampling" data-testid="display-sampling">
                      {model.notes.find((n) => n.id === "sample")?.detail}
                    </p>
                  )}
                <ChartCanvas model={model} />
                <div className="chart-summary">
                  {model.summary.map((s) => (
                    <p key={s}>{s}</p>
                  ))}
                </div>
              </>
            )}
          </section>
          {model?.plot && (
            <>
              <section
                className="visualization-table"
                role="region"
                aria-labelledby="values-title"
              >
                <h3 id="values-title">Read the values behind the view.</h3>
                <p className="small-copy">
                  {applied.kind === "scatter"
                    ? "All eligible pairs, including pairs absent from a display sample."
                    : "Derived bins, groups, chronological periods or pairwise coefficients; source rows stay unchanged."}{" "}
                  Twenty rows per page. Select Inspect for a keyboard-accessible value
                  summary.
                </p>
                <div
                  className="table-scroll"
                  role="region"
                  tabIndex={0}
                  aria-label="Visualization values"
                >
                  <table>
                    <caption>
                      {chartNames[model.spec.kind]} values ·{" "}
                      {model.table.total.toLocaleString("en-US")} total records
                    </caption>
                    <thead>
                      <tr>
                        {model.table.headers.map((h, i) => (
                          <th key={i} scope="col">
                            {h}
                          </th>
                        ))}
                        <th scope="col">Inspect</th>
                      </tr>
                    </thead>
                    <tbody>
                      {model.table.rows.map((row, i) => (
                        <tr key={model.table.offset + i}>
                          {row.map((cell, j) => (
                            <td key={j}>
                              {typeof cell === "number" ? (
                                formatValue(cell)
                              ) : cell === null ? (
                                "Unavailable"
                              ) : cell.length > 80 ? (
                                <details>
                                  <summary>{shortLabel(cell, 70)}</summary>
                                  {cell}
                                </details>
                              ) : (
                                cell
                              )}
                            </td>
                          ))}
                          <td>
                            <button
                              type="button"
                              onClick={() => setSelected(i)}
                              aria-label={
                                "Inspect visualization record " +
                                (model.table.offset + i + 1)
                              }
                            >
                              Inspect
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="pagination">
                  <button
                    type="button"
                    disabled={!model.table.offset || busy}
                    onClick={() => {
                      setOffset(model.table.offset - 20);
                      setSelected(null);
                    }}
                  >
                    Previous values
                  </button>
                  <span>
                    {model.table.offset + 1}–
                    {model.table.offset + model.table.rows.length} of {model.table.total}
                  </span>
                  <button
                    type="button"
                    disabled={
                      model.table.offset + model.table.rows.length >= model.table.total ||
                      busy
                    }
                    onClick={() => {
                      setOffset(model.table.offset + 20);
                      setSelected(null);
                    }}
                  >
                    Next values
                  </button>
                </div>
                <p className="value-inspection" role="status">
                  {selected !== null && model.table.rows[selected]
                    ? model.table.headers
                        .map(
                          (h, j) =>
                            h + ": " + (model.table.rows[selected]![j] ?? "Unavailable"),
                        )
                        .join(" · ")
                    : "Choose Inspect to read an exact record. Displayed numbers are rounded; CSV retains numeric precision."}
                </p>
              </section>
              <ChartExports
                key={JSON.stringify([profile.id, model.spec, busy, dirty])}
                model={model}
                disabled={busy || dirty}
              />
            </>
          )}
          <section
            className="interpretation-panel"
            role="region"
            aria-labelledby="interpretation-title"
          >
            <p className="eyebrow">THE CHART IS A STARTING POINT</p>
            <h2 id="interpretation-title">What does this view let you say?</h2>
            <dl className="chart-guidance">
              <div>
                <dt>Why this view may fit</dt>
                <dd>{guidance.why}</dd>
              </div>
              <div>
                <dt>A question to investigate</dt>
                <dd>{guidance.question}</dd>
              </div>
              <div>
                <dt>What it cannot establish</dt>
                <dd>{guidance.limitation}</dd>
              </div>
              <div>
                <dt>Useful alternatives</dt>
                <dd>{guidance.alternatives}</dd>
              </div>
            </dl>
            {model?.notes.map((note) => (
              <details key={note.id} className="chart-note">
                <summary>
                  <span className="evidence-label">
                    {note.status === "observed" ? "Observed" : "Consider"}
                  </span>
                  {note.title}
                </summary>
                <p>{note.detail}</p>
              </details>
            ))}
            <p className="small-copy">
              Detected conditions describe this view. Methodological concerns require
              collection context and student judgment; InsightLab does not certify
              validity or prove bias.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
export function VisualizationStudio() {
  const { dataset, pending, error, message } = useDataset();
  return (
    <div className="shell studio-page">
      <header className="doctor-intro">
        <div>
          <p className="eyebrow">LET YOUR QUESTION SHAPE THE CHART</p>
          <h1>Visualization Studio</h1>
        </div>
        <span className="local-badge">Local charts · Explicit methods</span>
      </header>
      <WorkspaceGuide
        module="visualization"
        resultsId={dataset ? "chart-title" : undefined}
      />
      <details
        className="studio-ingestion"
        open={
          !dataset || !!pending || !!error || message.startsWith("Processing canceled")
        }
      >
        <summary>
          {dataset
            ? "Choose or replace the dataset"
            : "Start with a local CSV or synthetic example"}
        </summary>
        <DatasetUpload idPrefix="studio" />
      </details>
      {dataset ? (
        <Workspace key={dataset.id} profile={dataset} />
      ) : (
        <section className="doctor-empty">
          <h2>Bring the same data, ask another question.</h2>
          <p>
            Choose an example above, or{" "}
            <Link href="/dataset-doctor">start in Dataset Doctor</Link>. An accepted
            dataset will be shared here without another import.
          </p>
          <p className="small-copy">
            Six chart types with explicit exclusions. Your source values remain unchanged.
          </p>
        </section>
      )}
    </div>
  );
}
