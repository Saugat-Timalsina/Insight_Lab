"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useEvidenceSession } from "@/features/evidence/session-provider";
import { useDataset } from "@/features/dataset/session-provider";
import type { AnalysisConfig, AnalysisResult, AnalysisTable } from "@/types/analysis";
import type { ChartDownload } from "@/types/visualization";
type Reply =
  | { kind: "result"; requestId: number; result: AnalysisResult }
  | { kind: "page"; requestId: number; page: AnalysisTable }
  | { kind: "export"; requestId: number; download: ChartDownload }
  | { kind: "error"; requestId: number; message: string };
export function useAnalysis(config: AnalysisConfig) {
  const { publishAnalysis, invalidate } = useEvidenceSession();
  const { dataset, analysisInput } = useDataset(),
    key = JSON.stringify([dataset?.id, config]),
    latestKey = useRef(key),
    generation = useRef(0),
    worker = useRef<Worker | null>(null),
    queries = useRef(
      new Map<
        number,
        {
          resolve: (v: AnalysisTable | ChartDownload) => void;
          reject: (e: Error) => void;
          timer: ReturnType<typeof setTimeout>;
        }
      >(),
    ),
    seq = useRef(0),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [live, setLive] = useState(false);
  const [completed, setCompleted] = useState<{
      key: string;
      result: AnalysisResult;
      ms: number;
    } | null>(null),
    [status, setStatus] = useState<{
      key: string;
      state: "busy" | "error" | "canceled";
      message: string;
    } | null>(null);
  const terminate = useCallback(() => {
    generation.current++;
    worker.current?.terminate();
    worker.current = null;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    for (const q of queries.current.values()) {
      clearTimeout(q.timer);
      q.reject(new Error("Analysis changed or canceled."));
    }
    queries.current.clear();
  }, []);
  useLayoutEffect(() => {
    latestKey.current = key;
    if (timer.current) {
      terminate();
      setLive(false);
      setStatus({
        key,
        state: "canceled",
        message:
          "Settings changed. Pending analysis canceled; earlier results are stale. Run the current settings.",
      });
    }
  }, [key, terminate]);
  // Retain the last applied worker for table pages while draft controls change.
  // Key comparison marks its result stale; a new run, cancel or unmount terminates it.
  useEffect(() => () => terminate(), [terminate]);
  const run = useCallback(async () => {
    invalidate(
      "analysis",
      "A new analysis was requested; the earlier result needs review.",
    );
    terminate();
    setLive(false);
    const current = generation.current,
      started = performance.now();
    setStatus({ key, state: "busy", message: "Preparing selected values locally…" });
    const fail = (message: string) => {
      if (current !== generation.current) return;
      terminate();
      setLive(false);
      setStatus({ key, state: "error", message });
    };
    timer.current = setTimeout(
      () =>
        fail(
          "Analysis exceeded ten seconds. Try a smaller selection; the accepted dataset is unchanged.",
        ),
      10000,
    );
    try {
      const input = await analysisInput(config);
      if (current !== generation.current) return;
      const w = new Worker(
        new URL("../../workers/statistics.worker.ts", import.meta.url),
      );
      worker.current = w;
      const requestId = ++seq.current;
      w.onmessage = (event: MessageEvent<Reply>) => {
        if (current !== generation.current || latestKey.current !== key) return;
        const data = event.data;
        if (data.kind === "result" && data.requestId === requestId) {
          if (timer.current) clearTimeout(timer.current);
          timer.current = null;
          setCompleted({ key, result: data.result, ms: performance.now() - started });
          publishAnalysis(data.result);
          setLive(true);
          setStatus(null);
        } else if (data.kind === "error") {
          const q = queries.current.get(data.requestId);
          if (q) {
            clearTimeout(q.timer);
            queries.current.delete(data.requestId);
            q.reject(new Error(data.message));
          } else fail(data.message);
        } else if (data.kind === "page" || data.kind === "export") {
          const q = queries.current.get(data.requestId);
          if (q) {
            clearTimeout(q.timer);
            queries.current.delete(data.requestId);
            q.resolve(data.kind === "page" ? data.page : data.download);
          }
        }
      };
      w.onerror = () =>
        fail(
          "The local analysis worker stopped. Run the analysis again; your dataset remains intact.",
        );
      w.postMessage({ kind: "run", requestId, input });
    } catch (error) {
      fail(
        error instanceof Error ? error.message : "The analysis could not start safely.",
      );
    }
  }, [analysisInput, config, key, terminate, invalidate, publishAnalysis]);
  const current = completed?.key === key && live,
    busy = status?.state === "busy";
  const query = useCallback(
    <T extends AnalysisTable | ChartDownload>(
      payload:
        | { kind: "page"; tableId: string; offset: number }
        | { kind: "export"; format: "json" | "csv" },
    ): Promise<T> =>
      new Promise((resolve, reject) => {
        if (!current || !worker.current) {
          reject(
            new Error("Run the current analysis before inspecting or exporting it."),
          );
          return;
        }
        const requestId = ++seq.current,
          timeout = setTimeout(() => {
            queries.current.delete(requestId);
            reject(new Error("The local result request timed out."));
          }, 10000);
        queries.current.set(requestId, {
          resolve: (v) => resolve(v as T),
          reject,
          timer: timeout,
        });
        worker.current.postMessage({ ...payload, requestId });
      }),
    [current],
  );
  return {
    result: completed?.result ?? null,
    elapsed: completed?.ms ?? null,
    current,
    busy,
    message:
      status?.key === key
        ? status.message
        : completed?.key === key
          ? "Analysis ready."
          : completed
            ? "Settings changed. Previous results are stale; run to apply these settings."
            : "Choose settings and run an analysis.",
    run,
    cancel: () => {
      invalidate("analysis", "The analysis was canceled or reset.");
      terminate();
      setLive(false);
      setStatus({
        key,
        state: "canceled",
        message: "Analysis canceled. The accepted dataset is unchanged.",
      });
    },
    page: (tableId: string, offset: number) =>
      query<AnalysisTable>({ kind: "page", tableId, offset }),
    download: (format: "json" | "csv") =>
      query<ChartDownload>({ kind: "export", format }),
  };
}
