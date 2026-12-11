"use client";
import { createContext, useContext, useState } from "react";
import { useDataset } from "@/features/dataset/session-provider";
import { emptyReadiness } from "@/lib/readiness/catalog";
import type { ReadinessState } from "@/types/readiness";
const Context = createContext<{
  state: ReadinessState;
  epoch: number;
  reset: () => void;
  setState: React.Dispatch<React.SetStateAction<ReadinessState>>;
} | null>(null);
export function ReadinessProvider({ children }: { children: React.ReactNode }) {
  const { dataset } = useDataset(),
    did = dataset?.id ?? null;
  const [store, setStore] = useState<{
    did: string | null;
    state: ReadinessState;
    epoch: number;
  }>(() => ({ did, state: emptyReadiness(), epoch: 0 }));
  if (store.did !== did)
    setStore({
      did,
      state: did === null ? emptyReadiness() : store.state,
      epoch: did === null ? store.epoch + 1 : store.epoch,
    });
  return (
    <Context.Provider
      value={{
        state: store.state,
        epoch: store.epoch,
        reset: () =>
          setStore((s) => ({ ...s, state: emptyReadiness(), epoch: s.epoch + 1 })),
        setState: (update) =>
          setStore((s) => ({
            ...s,
            state: typeof update === "function" ? update(s.state) : update,
          })),
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useReadinessSession() {
  const c = useContext(Context);
  if (!c) throw new Error("Readiness session missing.");
  return c;
}
