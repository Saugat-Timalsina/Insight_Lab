"use client";
import { useEffect, useRef, useState } from "react";
import type { ExperimentConfig, ExperimentResult } from "@/types/experiments";
export function useExperiment(config: ExperimentConfig, revision: number) {
  const key = JSON.stringify([config, revision]);
  const worker = useRef<Worker | null>(null),
    stop = useRef<() => void>(() => {}),
    sequence = useRef(0);
  const [completed, setCompleted] = useState<{
    key: string;
    result: ExperimentResult;
    elapsed: number;
  } | null>(null);
  const [halted, setHalted] = useState<{ key: string; message: string } | null>(null);
  useEffect(() => {
    let active = true,
      watchdog: ReturnType<typeof setTimeout> | undefined;
    const terminate = () => {
      active = false;
      worker.current?.terminate();
      worker.current = null;
      if (watchdog) clearTimeout(watchdog);
    };
    const timer = setTimeout(() => {
      const requestId = ++sequence.current,
        started = performance.now();
      try {
        const w = new Worker(
          new URL("../../workers/experiments.worker.ts", import.meta.url),
        );
        worker.current = w;
        watchdog = setTimeout(() => {
          terminate();
          setHalted({
            key,
            message:
              "The experiment exceeded its time limit. Replay or reset to try again.",
          });
        }, 10000);
        w.onmessage = (
          event: MessageEvent<{
            requestId: number;
            result?: ExperimentResult;
            error?: string;
          }>,
        ) => {
          if (!active || event.data.requestId !== requestId) return;
          if (event.data.result)
            setCompleted({
              key,
              result: event.data.result,
              elapsed: performance.now() - started,
            });
          else
            setHalted({
              key,
              message:
                event.data.error ??
                "The experiment did not return a result. Replay or reset.",
            });
          terminate();
        };
        w.onerror = () => {
          if (active) {
            setHalted({
              key,
              message:
                "The local simulation worker stopped. Replay or reset to try again.",
            });
            terminate();
          }
        };
        w.postMessage({ requestId, config: JSON.parse(key)[0] as ExperimentConfig });
      } catch {
        terminate();
        setHalted({
          key,
          message: "The local simulation worker could not start. Replay or reset.",
        });
      }
    }, 120);
    stop.current = () => {
      clearTimeout(timer);
      terminate();
      setHalted({ key, message: "Experiment canceled. Replay to run these settings." });
    };
    return () => {
      clearTimeout(timer);
      terminate();
    };
  }, [key]);
  return {
    result: completed?.result ?? null,
    elapsed: completed?.elapsed ?? null,
    ready: completed?.key === key,
    busy: completed?.key !== key && halted?.key !== key,
    message: halted?.key === key ? halted.message : null,
    cancel: () => stop.current(),
  };
}
