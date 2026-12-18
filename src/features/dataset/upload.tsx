"use client";
import { useState } from "react";
import { useDataset } from "./session-provider";
import { examples } from "@/content/examples";
import exampleData from "@/content/example-data.json";
import { Icon } from "@/components/ui/icon";
export function DatasetUpload({
  idPrefix = "doctor",
  compact = false,
}: {
  idPrefix?: string;
  compact?: boolean;
}) {
  const {
    dataset,
    pending,
    error,
    message,
    canRestart,
    loadFile,
    cancel,
    restart,
    clear,
    reportError,
  } = useDataset();
  const [dragging, setDragging] = useState(false);
  function example(id: string, file: string) {
    const data: Record<string, string> = exampleData;
    const csv = data[id];
    if (csv !== undefined)
      loadFile(new File([csv], file, { type: "text/csv" }), {
        kind: "synthetic",
        exampleId: id,
      });
  }
  const chooser = (
    <div
      className="upload-zone"
      data-dragging={dragging}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        const files = event.dataTransfer.files;
        if (files.length !== 1) {
          reportError("Choose one CSV at a time.");
          return;
        }
        if (files[0]) loadFile(files[0]);
      }}
    >
      <div className="upload-icon">
        <Icon name="table" />
      </div>
      <div>
        <h2 id={idPrefix + "-upload-heading"}>
          {dataset ? "Inspect another dataset" : "Start with a dataset"}
        </h2>
        <p>Drop one CSV here, or choose a file.</p>
        <label htmlFor={idPrefix + "-csv-upload"} className="field-label">
          Local CSV file
        </label>
        <input
          id={idPrefix + "-csv-upload"}
          type="file"
          accept=".csv,text/csv"
          aria-describedby={idPrefix + "-upload-limits " + idPrefix + "-upload-privacy"}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) loadFile(file);
          }}
        />
        <p id={idPrefix + "-upload-limits"} className="small-copy">
          UTF-8 · Comma-separated · Up to 5 MiB, 20,000 rows, 100 columns.
          <br />
          Headers up to 256 and cells up to 10,000 UTF-16 code units.
        </p>
      </div>
    </div>
  );
  return (
    <section
      className="ingestion"
      role="region"
      aria-labelledby={idPrefix + "-upload-heading"}
    >
      {compact ? (
        <details
          className="method-details"
          open={
            !dataset || !!pending || !!error || message.startsWith("Processing canceled")
          }
        >
          <summary>
            {dataset ? "Choose or replace the dataset" : "Start with a local CSV"}
          </summary>
          {chooser}
        </details>
      ) : (
        chooser
      )}
      <p id={idPrefix + "-upload-privacy"} className="upload-privacy">
        <Icon name="shield" />
        <span>
          Use public or synthetic data. Do not select personal or sensitive information.
          Processing stays in this browser. Refreshing discards the session.
        </span>
      </p>
      {pending && (
        <div className="processing-panel">
          <div>
            <strong>{pending.stage}</strong>
            <span>{pending.progress}%</span>
          </div>
          <progress
            aria-label="Dataset processing progress"
            value={pending.progress}
            max={100}
          />
          <button className="button button-secondary" onClick={cancel}>
            Cancel processing
          </button>
          <p className="small-copy">
            A replacement is accepted only when all checks finish.
          </p>
        </div>
      )}
      <p
        data-testid="processing-status"
        className="session-message"
        role="status"
        aria-live="polite"
      >
        {pending ? pending.stage : message}
      </p>
      {error && (
        <div role="alert" className="dataset-error">
          <strong>We couldn’t accept this file.</strong>
          <p>{error}</p>
          {dataset && <p>Your previous dataset is still available below.</p>}
        </div>
      )}
      <div className="dataset-actions">
        {canRestart && !pending && (
          <button className="text-button" onClick={restart}>
            Restart last file
          </button>
        )}
        {(dataset || canRestart || pending) && (
          <button className="text-button" onClick={clear}>
            Reset session
          </button>
        )}
      </div>
      <details className="example-disclosure" open={!dataset}>
        <summary>
          Try a synthetic example <span>Fictional observations only</span>
        </summary>
        <div className="example-grid">
          {examples.map((item) => (
            <article key={item.id}>
              <p className="eyebrow">{item.tag}</p>
              <h3>{item.name}</h3>
              <p>{item.description}</p>
              <p className="small-copy">{item.characteristics}</p>
              <button
                className="text-button"
                onClick={() => example(item.id, item.file)}
                disabled={pending !== null}
              >
                {"Load " + item.name}
                <Icon name="arrow" />
              </button>
            </article>
          ))}
        </div>
      </details>
    </section>
  );
}
