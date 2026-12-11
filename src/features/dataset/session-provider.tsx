"use client";
import type { AnalysisConfig, AnalysisInput } from "@/types/analysis";
import type {
  ChartSpec,
  ChartModel,
  CategoryPage,
  ChartDownload,
} from "@/types/visualization";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { validateFile } from "@/lib/csv/limits";
import type {
  ColumnDetail,
  DatasetProfile,
  DatasetSource,
  PreviewPage,
  WorkerRequest,
  WorkerResponse,
} from "@/types/dataset";
type Pending = { id: string; stage: string; progress: number };
type QueryValue =
  AnalysisInput | PreviewPage | ColumnDetail | ChartModel | CategoryPage | ChartDownload;
type Query = {
  resolve: (value: QueryValue) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
};
type Session = {
  dataset: DatasetProfile | null;
  pending: Pending | null;
  error: string | null;
  message: string;
  canRestart: boolean;
  loadFile: (file: File, source?: DatasetSource) => void;
  cancel: () => void;
  restart: () => void;
  clear: () => void;
  preview: (offset: number) => Promise<PreviewPage>;
  column: (id: string, offset: number) => Promise<ColumnDetail>;
  chart: (spec: ChartSpec, offset?: number) => Promise<ChartModel>;
  analysisInput: (config: AnalysisConfig) => Promise<AnalysisInput>;
  categories: (columnId: string, search: string, offset: number) => Promise<CategoryPage>;
  exportChart: (spec: ChartSpec, format: "csv" | "json") => Promise<ChartDownload>;
  reportError: (message: string) => void;
};
const Context = createContext<Session | null>(null);
export function DatasetProvider({ children }: { children: React.ReactNode }) {
  const [dataset, setDataset] = useState<DatasetProfile | null>(null),
    [pending, setPending] = useState<Pending | null>(null),
    [error, setError] = useState<string | null>(null),
    [message, setMessage] = useState(""),
    [canRestart, setCanRestart] = useState(false);
  const active = useRef<{ id: string; worker: Worker } | null>(null),
    job = useRef<{
      id: string;
      worker: Worker;
      timer: ReturnType<typeof setTimeout>;
    } | null>(null),
    last = useRef<{ file: File; source: DatasetSource } | null>(null),
    queries = useRef(new Map<number, Query>()),
    sequence = useRef(0);
  const rejectQueries = useCallback(() => {
    for (const q of queries.current.values()) {
      clearTimeout(q.timer);
      q.reject(new Error("The dataset changed. Request the view again."));
    }
    queries.current.clear();
  }, []);
  const stopPending = useCallback(() => {
    if (job.current) {
      job.current.worker.terminate();
      clearTimeout(job.current.timer);
      job.current = null;
    }
  }, []);
  const cancel = useCallback(() => {
    stopPending();
    setPending(null);
    setMessage("Processing canceled. Your previous accepted dataset is unchanged.");
  }, [stopPending]);
  const clear = useCallback(() => {
    stopPending();
    active.current?.worker.terminate();
    active.current = null;
    last.current = null;
    rejectQueries();
    setDataset(null);
    setPending(null);
    setError(null);
    setMessage("Session cleared from the application.");
    setCanRestart(false);
  }, [stopPending, rejectQueries]);
  const loadFile = useCallback(
    (file: File, source: DatasetSource = { kind: "local" }) => {
      stopPending();
      setPending(null);
      setError(null);
      setMessage("");
      last.current = { file, source };
      setCanRestart(true);
      try {
        validateFile(file);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Choose a valid CSV.");
        return;
      }
      const id = "dataset-" + ++sequence.current;
      let worker: Worker;
      try {
        worker = new Worker(new URL("../../workers/dataset.worker.ts", import.meta.url));
      } catch {
        setError("The browser worker could not start. Try reloading the application.");
        return;
      }
      const fail = (text: string) => {
        if (job.current?.id !== id) return;
        stopPending();
        setPending(null);
        setError(text);
      };
      const timer = setTimeout(
        () =>
          fail(
            "Processing exceeded 30 seconds. Try a smaller file. Your previous dataset is unchanged.",
          ),
        30_000,
      );
      job.current = { id, worker, timer };
      setPending({ id, stage: "Reading file", progress: 0 });
      worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
        const data = event.data;
        if (data.jobId !== id) return;
        if (data.kind === "progress" && job.current?.id === id)
          setPending({ id, stage: data.stage, progress: data.progress });
        if (data.kind === "error") fail(data.message);
        if (data.kind === "ready" && job.current?.id === id) {
          clearTimeout(timer);
          active.current?.worker.terminate();
          rejectQueries();
          active.current = { id, worker };
          job.current = null;
          setDataset(data.profile);
          setPending(null);
          setError(null);
          setMessage("Dataset ready. Source values have not been changed.");
        }
        if (active.current?.id !== id) return;
        if (
          data.kind === "preview" ||
          data.kind === "column" ||
          data.kind === "query-error" ||
          data.kind === "chart" ||
          data.kind === "categories" ||
          data.kind === "chart-export" ||
          data.kind === "analysis-input"
        ) {
          const q = queries.current.get(data.requestId);
          if (!q) return;
          clearTimeout(q.timer);
          queries.current.delete(data.requestId);
          if (data.kind === "query-error") q.reject(new Error(data.message));
          else if (data.kind === "analysis-input") q.resolve(data.input);
          else if (data.kind === "chart") q.resolve(data.model);
          else if (data.kind === "chart-export") q.resolve(data.download);
          else q.resolve(data.kind === "column" ? data.detail : data.page);
        }
      };
      worker.onerror = () => {
        if (job.current?.id === id)
          fail(
            "The worker stopped unexpectedly. Try again; your previous dataset is unchanged.",
          );
        else if (active.current?.id === id) {
          rejectQueries();
          setError("The active worker stopped. Reload the file to continue.");
        }
      };
      worker.postMessage({
        kind: "load",
        jobId: id,
        file,
        source,
      } satisfies WorkerRequest);
    },
    [stopPending, rejectQueries],
  );
  const query = useCallback(
    <T extends QueryValue>(
      payload:
        | { kind: "analysis-input"; config: AnalysisConfig }
        | { kind: "preview"; offset: number }
        | { kind: "column"; columnId: string; offset: number }
        | { kind: "chart"; spec: ChartSpec; offset: number }
        | { kind: "categories"; columnId: string; search: string; offset: number }
        | { kind: "chart-export"; spec: ChartSpec; format: "csv" | "json" },
    ): Promise<T> =>
      new Promise((resolve, reject) => {
        const current = active.current;
        if (!current) {
          reject(new Error("No active dataset."));
          return;
        }
        const requestId = ++sequence.current;
        const timer = setTimeout(() => {
          queries.current.delete(requestId);
          reject(new Error("This view timed out. Try again."));
        }, 5000);
        queries.current.set(requestId, {
          resolve: (value) => resolve(value as T),
          reject,
          timer,
        });
        try {
          current.worker.postMessage({
            ...payload,
            jobId: current.id,
            requestId,
          } satisfies WorkerRequest);
        } catch {
          clearTimeout(timer);
          queries.current.delete(requestId);
          reject(new Error("This dataset is no longer active."));
        }
      }),
    [],
  );
  const analysisInput = useCallback(
    (config: AnalysisConfig) => query<AnalysisInput>({ kind: "analysis-input", config }),
    [query],
  );
  const preview = useCallback(
    (offset: number) => query<PreviewPage>({ kind: "preview", offset }),
    [query],
  );
  const column = useCallback(
    (columnId: string, offset: number) =>
      query<ColumnDetail>({ kind: "column", columnId, offset }),
    [query],
  );
  const chart = useCallback(
    (spec: ChartSpec, offset = 0) => query<ChartModel>({ kind: "chart", spec, offset }),
    [query],
  );
  const categories = useCallback(
    (columnId: string, search: string, offset: number) =>
      query<CategoryPage>({ kind: "categories", columnId, search, offset }),
    [query],
  );
  const exportChart = useCallback(
    (spec: ChartSpec, format: "csv" | "json") =>
      query<ChartDownload>({ kind: "chart-export", spec, format }),
    [query],
  );
  const restart = useCallback(() => {
    if (last.current) loadFile(last.current.file, last.current.source);
  }, [loadFile]);
  useEffect(
    () => () => {
      stopPending();
      active.current?.worker.terminate();
      for (const q of queries.current.values()) {
        clearTimeout(q.timer);
        q.reject(new Error("Session ended."));
      }
      queries.current.clear();
    },
    [stopPending],
  );
  return (
    <Context.Provider
      value={{
        dataset,
        pending,
        error,
        message,
        canRestart,
        loadFile,
        cancel,
        restart,
        clear,
        preview,
        column,
        chart,
        categories,
        exportChart,
        analysisInput,
        reportError: setError,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useDataset() {
  const context = useContext(Context);
  if (!context) throw new Error("DatasetProvider is required.");
  return context;
}
export function DatasetSessionBar() {
  const { dataset, clear } = useDataset();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  if (!dataset) return null;
  return (
    <aside className="session-bar" aria-label="Active dataset session">
      <div className="shell">
        <p>
          <strong>Session dataset:</strong>{" "}
          <span title={dataset.name}>{dataset.name}</span>
          <span className="session-note">Refresh clears unsaved data.</span>
        </p>
        <Link href="/dataset-doctor">Inspect dataset</Link>
        {confirmId === dataset.id ? (
          <div className="session-clear-confirm">
            <p>
              Clear the accepted dataset, linked evidence, project, journal and responses?
              Export your readiness report first if needed.
            </p>
            <button
              onClick={() => {
                setConfirmId(null);
                clear();
              }}
            >
              Confirm clear session
            </button>
            <button onClick={() => setConfirmId(null)}>Keep session</button>
          </div>
        ) : (
          <button onClick={() => setConfirmId(dataset.id)}>Clear session</button>
        )}
      </div>
    </aside>
  );
}
