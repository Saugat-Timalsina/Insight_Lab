"use client";
import { useEffect, useState } from "react";
import { useDataset } from "@/features/dataset/session-provider";
import type { CategoryPage } from "@/types/visualization";
import { shortLabel } from "@/lib/visualization/svg";
export function CategoryPicker({
  columnId,
  selected,
  limit,
  onChange,
}: {
  columnId: string;
  selected: string[];
  limit: number;
  onChange: (values: string[]) => void;
}) {
  const { categories } = useDataset();
  const [search, setSearch] = useState(""),
    [offset, setOffset] = useState(0),
    [result, setResult] = useState<{
      key: string;
      page: CategoryPage | null;
      error: boolean;
    }>({ key: "", page: null, error: false });
  const key = JSON.stringify([columnId, search, offset]);
  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      categories(columnId, search, offset)
        .then((page) => {
          if (current) setResult({ key, page, error: false });
        })
        .catch(() => {
          if (current) setResult({ key, page: null, error: true });
        });
    }, 120);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [columnId, search, offset, key, categories]);
  const busy = result.key !== key,
    page = busy ? null : result.page;
  return (
    <fieldset className="category-picker">
      <legend>Category selection</legend>
      <p className="small-copy">
        {selected.length
          ? selected.length + " explicitly selected"
          : "All raw categories (when within the chart limit)"}
        . Limit {limit}. Select checkboxes to restrict the chart; no Other group is
        created. Counts here use source nonmissing values.
      </p>
      <label>
        Find categories
        <input
          type="search"
          maxLength={100}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setOffset(0);
          }}
        />
      </label>
      {busy ? (
        <p role="status">Finding categories…</p>
      ) : result.error ? (
        <p role="alert">Categories could not load. Reselect the variable.</p>
      ) : (
        page && (
          <>
            <div className="category-options">
              {page.options.map((o) => (
                <label key={o.value}>
                  <input
                    type="checkbox"
                    checked={selected.includes(o.value)}
                    disabled={!selected.includes(o.value) && selected.length >= limit}
                    onChange={(e) =>
                      onChange(
                        e.target.checked
                          ? [...selected, o.value]
                          : selected.filter((v) => v !== o.value),
                      )
                    }
                  />
                  <span title={o.value}>
                    {shortLabel(o.value, 55)} <small>({o.count})</small>
                  </span>
                </label>
              ))}
            </div>
            {!page.options.length && <p>No matching categories.</p>}
            <div className="pagination">
              <button
                type="button"
                disabled={!page.offset}
                onClick={() => setOffset(page.offset - 10)}
              >
                Previous categories
              </button>
              <span>
                {page.total
                  ? `${page.offset + 1}–${page.offset + page.options.length}`
                  : "0"}{" "}
                of {page.total}
              </span>
              <button
                type="button"
                disabled={page.offset + page.options.length >= page.total}
                onClick={() => setOffset(page.offset + 10)}
              >
                Next categories
              </button>
            </div>
          </>
        )
      )}
      {selected.length > 0 && (
        <>
          <p className="small-copy">
            Selected: {selected.map((s) => shortLabel(s, 35)).join("; ")}
          </p>
          <button type="button" className="text-button" onClick={() => onChange([])}>
            Clear category selection
          </button>
        </>
      )}
    </fieldset>
  );
}
