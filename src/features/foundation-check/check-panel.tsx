"use client";
import { useEffect, useRef, useState } from "react";
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import type { CheckResponse } from "@/types/foundation-check";
const fixture = "x,y\n1,2\n2,4\n3,6\n4,8\n5,10";
export function CheckPanel() {
  const worker = useRef<Worker | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const id = useRef(0);
  const [message, setMessage] = useState("Ready to run the synthetic check.");
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<CheckResponse | null>(null);
  function stop() {
    worker.current?.terminate();
    worker.current = null;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }
  useEffect(
    () => () => {
      worker.current?.terminate();
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  function run() {
    stop();
    setResult(null);
    setRunning(true);
    setMessage("Running browser worker...");
    const requestId = ++id.current;
    const instance = new Worker(
      new URL("../../workers/foundation.worker.ts", import.meta.url),
    );
    worker.current = instance;
    instance.onmessage = (event: MessageEvent<CheckResponse>) => {
      if (event.data.id !== id.current) return;
      setResult(event.data);
      setMessage(
        event.data.ok ? "Worker, CSV, and statistics check passed." : event.data.error,
      );
      setRunning(false);
      stop();
    };
    instance.onerror = () => {
      setMessage("Worker failed to load.");
      setRunning(false);
      stop();
    };
    timer.current = setTimeout(() => {
      setMessage("Worker timed out.");
      setRunning(false);
      stop();
    }, 8000);
    instance.postMessage({ id: requestId, csv: fixture });
  }
  function cancel() {
    id.current++;
    stop();
    setRunning(false);
    setMessage("Check canceled.");
  }
  return (
    <section className="check-panel" aria-label="Isolated foundation checks">
      <h2>Production integration fixture</h2>
      <p>Synthetic x = 1...5; y = 2x. This is a technical proof, not a student tool.</p>
      <div className="actions">
        <button className="button button-primary" disabled={running} onClick={run}>
          Run synthetic check
        </button>
        <button className="button button-secondary" disabled={!running} onClick={cancel}>
          Cancel check
        </button>
      </div>
      <p role="status">{message}</p>
      {result?.ok && (
        <>
          <dl>
            <dt>Observations</dt>
            <dd data-testid="check-n">{result.summary.n}</dd>
            <dt>Mean of x</dt>
            <dd data-testid="check-mean">{result.summary.mean}</dd>
            <dt>Sample variance of x</dt>
            <dd data-testid="check-variance">{result.summary.sampleVariance}</dd>
          </dl>
          <figure aria-label="Synthetic chart integration">
            <div className="check-chart">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <ScatterChart
                  margin={{ top: 20, right: 25, bottom: 25, left: 10 }}
                  accessibilityLayer
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    type="number"
                    dataKey="x"
                    name="Synthetic x"
                    label={{ value: "Synthetic x", position: "bottom" }}
                  />
                  <YAxis type="number" dataKey="y" name="Synthetic y" />
                  <Tooltip cursor={{ strokeDasharray: "3 3" }} />
                  <Scatter
                    name="Synthetic fixture"
                    data={result.points}
                    fill="#0F766E"
                    isAnimationActive={false}
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
            <figcaption>
              Five synthetic points; y = 2x. Equivalent values follow.
            </figcaption>
          </figure>
          <table>
            <caption>Synthetic fixture values</caption>
            <thead>
              <tr>
                <th scope="col">x</th>
                <th scope="col">y</th>
              </tr>
            </thead>
            <tbody>
              {result.points.map((p) => (
                <tr key={p.x}>
                  <td>{p.x}</td>
                  <td>{p.y}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
