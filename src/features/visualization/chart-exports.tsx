"use client";
import { useEffect, useRef, useState } from "react";
import { useDataset } from "@/features/dataset/session-provider";
import { chartSvg } from "@/lib/visualization/svg";
import type { ChartModel } from "@/types/visualization";
export function ChartExports({
  model,
  disabled,
}: {
  model: ChartModel;
  disabled: boolean;
}) {
  const { exportChart } = useDataset();
  const [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false);
  const resources = useRef(new Map<string, ReturnType<typeof setTimeout>>()),
    alive = useRef(true),
    temporary = useRef(new Set<string>());
  useEffect(() => {
    alive.current = true;
    const urls = resources.current,
      temps = temporary.current;
    return () => {
      alive.current = false;
      for (const [url, timer] of urls) {
        clearTimeout(timer);
        URL.revokeObjectURL(url);
      }
      urls.clear();
      for (const url of temps) URL.revokeObjectURL(url);
      temps.clear();
    };
  }, []);
  function save(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob),
      link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    resources.current.set(
      url,
      setTimeout(() => {
        URL.revokeObjectURL(url);
        resources.current.delete(url);
      }, 1500),
    );
  }
  async function download(format: "svg" | "png" | "csv" | "json") {
    setBusy(true);
    setStatus("Preparing local export…");
    try {
      if (format === "csv" || format === "json") {
        const file = await exportChart(model.spec, format);
        if (alive.current)
          save(new Blob([file.text], { type: file.mime }), file.filename);
      } else {
        const svg = chartSvg(model);
        if (format === "svg")
          save(
            new Blob([svg], { type: "image/svg+xml;charset=utf-8" }),
            "insightlab-" + model.spec.kind + ".svg",
          );
        else {
          const url = URL.createObjectURL(
            new Blob([svg], { type: "image/svg+xml;charset=utf-8" }),
          );
          temporary.current.add(url);
          try {
            const image = new Image();
            await new Promise<void>((resolve, reject) => {
              image.onload = () => resolve();
              image.onerror = () => reject(new Error("Image conversion failed"));
              image.src = url;
            });
            if (!alive.current) return;
            const canvas = document.createElement("canvas");
            canvas.width = 1000;
            canvas.height = 690;
            const context = canvas.getContext("2d");
            if (!context) throw new Error("Canvas unavailable");
            context.drawImage(image, 0, 0);
            const blob = await new Promise<Blob>((resolve, reject) =>
              canvas.toBlob(
                (b) => (b ? resolve(b) : reject(new Error("Image conversion failed"))),
                "image/png",
              ),
            );
            if (alive.current) save(blob, "insightlab-" + model.spec.kind + ".png");
          } finally {
            URL.revokeObjectURL(url);
            temporary.current.delete(url);
          }
        }
      }
      if (alive.current) setStatus("Local export prepared. Review it before sharing.");
    } catch {
      if (alive.current)
        setStatus(
          "Export could not finish. Rebuild the current chart and try SVG or data export.",
        );
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  return (
    <section className="chart-exports" aria-label="Local visualization exports">
      <h3>Take your reasoning with you.</h3>
      <p className="small-copy">
        Images use the same prepared values in a portable layout. Data CSV exports the
        full eligible visualization table, including pairs omitted from a display sample;
        other charts export derived summaries. Methodology JSON records settings, counts
        and limitations. Exports may include selected values and labels; review before
        sharing. Formula-like text is protected in CSV; source values stay unchanged.
      </p>
      <div className="export-actions">
        {(
          [
            ["svg", "Download SVG image"],
            ["png", "Download PNG image"],
            ["csv", "Download visualization CSV"],
            ["json", "Download methodology JSON"],
          ] as const
        ).map(([format, label]) => (
          <button
            key={format}
            type="button"
            disabled={disabled || busy}
            onClick={() => void download(format)}
          >
            {label}
          </button>
        ))}
      </div>
      <p role="status">{status}</p>
    </section>
  );
}
