"use client";
import { useEffect, useState } from "react";
import type { DatasetProfile, PreviewPage } from "@/types/dataset";
import { useDataset } from "./session-provider";
import { shortValue } from "./format";
function RawCell({ value }: { value: string }) {
  if (value === "") return <span className="missing-cell">Empty</span>;
  if (!value.trim())
    return <span className="missing-cell">Whitespace ({value.length})</span>;
  return value.length > 100 ? (
    <details>
      <summary>{shortValue(value, 75)}</summary>
      <span className="raw-cell">{value}</span>
    </details>
  ) : (
    <span className="raw-cell">{value}</span>
  );
}
export function DataPreview({ profile }: { profile: DatasetProfile }) {
  const { preview } = useDataset();
  const [offset, setOffset] = useState(0),
    [page, setPage] = useState<PreviewPage | null>(null),
    [error, setError] = useState(false);
  useEffect(() => {
    let current = true;
    preview(offset)
      .then((value) => {
        if (current) {
          setPage(value);
          setError(false);
        }
      })
      .catch(() => {
        if (current) setError(true);
      });
    return () => {
      current = false;
    };
  }, [offset, preview]);
  return (
    <section className="preview-section" role="region" aria-labelledby="preview-title">
      <div className="section-title-row">
        <div>
          <p className="eyebrow">SOURCE VALUES</p>
          <h2 id="preview-title">Look at the actual rows.</h2>
        </div>
        <span className="small-copy">Read-only · Nothing cleaned or removed</span>
      </div>
      <p className="small-copy">
        Row numbers count parsed data records, not physical lines. Empty and
        whitespace-only cells are labeled; long values expand. Original strings remain in
        the worker.
      </p>
      {error ? (
        <p role="alert">Preview unavailable. Reload the dataset to try again.</p>
      ) : page ? (
        <>
          <div
            className="table-scroll preview-scroll"
            tabIndex={0}
            role="region"
            aria-label="Source data preview"
          >
            <table>
              <caption>
                Original data rows {page.offset + 1}–{page.offset + page.rows.length} of{" "}
                {page.total.toLocaleString("en-US")}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Row</th>
                  {profile.columns.map((c) => (
                    <th scope="col" key={c.id} className="raw-cell">
                      {c.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {page.rows.map((row) => (
                  <tr key={row.index}>
                    <th scope="row">
                      {row.index}
                      {row.duplicate && <span className="duplicate-label">Repeated</span>}
                    </th>
                    {row.cells.map((value, i) => (
                      <td key={i}>
                        <RawCell value={value} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pagination">
            <button
              onClick={() => setOffset(page.offset - 20)}
              disabled={page.offset === 0}
            >
              Previous rows
            </button>
            <span>
              {page.offset + 1}–{page.offset + page.rows.length}
            </span>
            <button
              onClick={() => setOffset(page.offset + 20)}
              disabled={page.offset + page.rows.length >= page.total}
            >
              Next rows
            </button>
          </div>
        </>
      ) : (
        <p role="status">Loading raw preview…</p>
      )}
    </section>
  );
}
