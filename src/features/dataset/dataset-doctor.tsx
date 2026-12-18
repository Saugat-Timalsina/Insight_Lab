"use client";
import { useState } from "react";
import Link from "next/link";
import { WorkspaceGuide } from "@/components/education/workspace-guide";
import { useDataset } from "./session-provider";
import { DatasetUpload } from "./upload";
import { ColumnInspector } from "./column-inspector";
import { DataPreview } from "./data-preview";
import { DiagnosticPanel } from "./diagnostic-panel";
import { percent } from "./format";
import type { DatasetProfile } from "@/types/dataset";
function DatasetWorkspace({ profile }: { profile: DatasetProfile }) {
  const [search, setSearch] = useState(""),
    [selected, setSelected] = useState(profile.columns[0]!.id);
  const column = profile.columns.find((c) => c.id === selected)!;
  const matches = profile.columns.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <div className="dataset-workspace">
      <section
        className="dataset-overview"
        role="region"
        aria-labelledby="overview-heading"
      >
        <div>
          <p className="eyebrow">
            {profile.source.kind === "synthetic"
              ? "SYNTHETIC EXAMPLE · FICTIONAL OBSERVATIONS"
              : "LOCAL DATASET · SESSION ONLY"}
          </p>
          <h2 id="overview-heading" className="dataset-filename">
            {profile.name}
          </h2>
          <p>Start with what’s observable. Then decide what needs investigation.</p>
        </div>
        <dl className="overview-metrics">
          <div>
            <dt>Data rows</dt>
            <dd data-testid="row-count">{profile.rows.toLocaleString("en-US")}</dd>
          </div>
          <div>
            <dt>Columns</dt>
            <dd data-testid="column-count">{profile.columnCount}</dd>
          </div>
          <div>
            <dt>Missing cells</dt>
            <dd data-testid="missing-count">
              {profile.missing.toLocaleString("en-US")}{" "}
              <span>{percent(profile.missing, profile.totalCells)}</span>
            </dd>
          </div>
          <div>
            <dt>Exact duplicate excess</dt>
            <dd data-testid="duplicate-count">
              {profile.duplicates.toLocaleString("en-US")}
            </dd>
          </div>
        </dl>
        <details className="method-details">
          <summary>How missing values and duplicates are counted</summary>
          <p>
            Missing means blank or whitespace-only. NA and similar tokens stay literal
            values. {profile.skippedBlankRecords} wholly blank records skipped. Duplicate
            counts include occurrences after the first.
          </p>
        </details>
      </section>
      <section
        className="column-workspace"
        role="region"
        aria-labelledby="profiles-heading"
      >
        <div className="section-title-row">
          <div>
            <p className="eyebrow">ONE COLUMN AT A TIME</p>
            <h2 id="profiles-heading">Understand the ingredients.</h2>
          </div>
          <label className="column-search">
            Find a column
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search column names"
            />
          </label>
        </div>
        <div className="column-layout">
          <div className="column-list">
            <div
              className="table-scroll"
              tabIndex={0}
              role="region"
              aria-label="Searchable column profiles"
            >
              <table>
                <caption>
                  {matches.length} of {profile.columnCount} columns · select to inspect
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Column / inferred type</th>
                    <th scope="col">Completeness</th>
                  </tr>
                </thead>
                <tbody>
                  {matches.map((c) => (
                    <tr key={c.id} data-selected={selected === c.id}>
                      <th scope="row">
                        <button
                          className="column-select"
                          aria-pressed={selected === c.id}
                          onClick={() => setSelected(c.id)}
                        >
                          <span>{c.name}</span>
                          <small>
                            {c.type}
                            {c.identifier ? " · possible ID" : ""}
                            {c.constant ? " · constant" : ""}
                          </small>
                        </button>
                      </th>
                      <td>
                        <meter
                          min={0}
                          max={profile.rows}
                          value={c.present}
                          aria-label={c.name + " nonmissing observations"}
                        />
                        <span>
                          {percent(c.present, profile.rows)}
                          <small>{c.missing} missing</small>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!matches.length && (
              <p className="small-copy">No columns match this search.</p>
            )}
            <p className="small-copy">
              Completeness describes presence, not correctness or research quality.
            </p>
          </div>
          <ColumnInspector key={column.id} profile={profile} column={column} />
        </div>
      </section>
      <DataPreview profile={profile} />
      <section className="dataset-diagnostics">
        <p className="eyebrow">EVIDENCE, THEN JUDGMENT</p>
        <h2>Questions worth following up.</h2>
        <p>
          These rules report observations and possible implications. They cannot establish
          representativeness, independence, or scientific validity.
        </p>
        <DiagnosticPanel
          title="Dataset observations"
          items={profile.diagnostics.filter((d) => !d.columnId)}
        />
      </section>
      <section className="next-steps">
        <h2>Before you move on</h2>
        <ol>
          <li>Check the source and codebook. What does each row represent?</li>
          <li>
            Write down one finding, one question, and any decision about exclusions.
          </li>
          <li>Keep your original file. No observations have been changed here.</li>
        </ol>
        <p>
          Your accepted dataset stays in this browser session when you visit another
          module. <Link href="/visualization-studio">Open Visualization Studio</Link> to
          explore charts with the same accepted dataset.
        </p>
      </section>
    </div>
  );
}
export function DatasetDoctor() {
  const { dataset } = useDataset();
  return (
    <div className="shell doctor-page">
      <header className="doctor-intro">
        <div>
          <p className="eyebrow">UNDERSTAND YOUR STARTING POINT</p>
          <h1>Dataset Doctor</h1>
          <p>Meet your data before you draw a conclusion.</p>
        </div>
        <span className="local-badge">Local processing · No account</span>
      </header>
      {dataset && <WorkspaceGuide module="dataset" resultsId="overview-heading" />}
      <DatasetUpload compact={!!dataset} />
      {!dataset && <WorkspaceGuide module="dataset" />}
      {dataset ? (
        <DatasetWorkspace key={dataset.id} profile={dataset} />
      ) : (
        <section className="doctor-empty">
          <h2>Every dataset has a story.</h2>
          <p>
            Start with a synthetic example, or inspect a public CSV. We’ll show what’s
            present, what’s missing, and what might deserve a second look.
          </p>
          <p className="small-copy">
            No quality score. No automatic cleaning. Your decisions stay with you.
          </p>
        </section>
      )}
    </div>
  );
}
