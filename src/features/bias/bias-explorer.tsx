"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { PageIntro, Notice } from "@/components/ui/primitives";
import { experiments, definition, initialConfig } from "@/content/experiments";
import type { ExperimentConfig, ExperimentId } from "@/types/experiments";
import { MAX_SEED } from "@/lib/simulations/core";
import { useExperiment } from "./use-experiment";
import { ExperimentDisplay, CausalDiagram } from "./experiment-display";
type Notes = { prediction: string; reflection: string };
function Workbench({
  config,
  onChange,
  notes,
  onNotes,
}: {
  config: ExperimentConfig;
  onChange: (c: ExperimentConfig) => void;
  notes: Notes;
  onNotes: (n: Notes) => void;
}) {
  const d = definition(config.id),
    [revision, setRevision] = useState(0),
    [seedText, setSeedText] = useState(String(config.seed)),
    simulation = useExperiment(config, revision),
    seedValid =
      /^\d+$/.test(seedText) && Number(seedText) >= 1 && Number(seedText) <= MAX_SEED;
  const changeSeed = (s: string) => {
    setSeedText(s);
    if (/^\d+$/.test(s) && Number(s) >= 1 && Number(s) <= MAX_SEED)
      onChange({ ...config, seed: Number(s) });
  };
  const reset = () => {
    const initial = initialConfig(d.id);
    onChange(initial);
    setSeedText(String(initial.seed));
    onNotes({ prediction: "", reflection: "" });
    setRevision((v) => v + 1);
  };
  return (
    <div className="bias-workbench">
      <header className="bias-workbench-intro">
        <p className="eyebrow">SYNTHETIC EXPERIMENT · {d.difficulty}</p>
        <h2 id="experiment-title" tabIndex={-1}>
          {d.title}
        </h2>
        <p className="body-large">{d.introduction}</p>
        <ul className="bias-objectives">
          {d.objectives.map((o) => (
            <li key={o}>{o}</li>
          ))}
        </ul>
      </header>
      <ol className="bias-sequence" aria-label="Learning sequence">
        {["Predict", "Experiment", "Observe", "Explain", "Reflect"].map((s, i) => (
          <li key={s}>
            <a href={`#bias-step-${i + 1}`}>
              <span>{i + 1}</span>
              {s}
            </a>
          </li>
        ))}
      </ol>
      <section id="bias-step-1" className="bias-step">
        <p className="eyebrow">01 / BEFORE YOU RUN</p>
        <h3>Predict</h3>
        <label htmlFor="bias-prediction">{d.prediction}</label>
        <textarea
          id="bias-prediction"
          rows={2}
          maxLength={500}
          value={notes.prediction}
          onChange={(e) => onNotes({ ...notes, prediction: e.target.value })}
          placeholder="Your prediction, in your own words (optional)"
        />
        <p className="small-copy">
          Your notes stay in this page’s memory. They are not graded, saved or sent
          anywhere.
        </p>
      </section>
      <section id="bias-step-2" className="bias-step">
        <p className="eyebrow">02 / CHANGE THE CONDITIONS</p>
        <h3>Experiment</h3>
        <div className="bias-controls">
          {d.controls.map((control) => {
            const id = "bias-control-" + control.key;
            return (
              <div className="bias-control" key={control.key}>
                <label htmlFor={id}>
                  {control.label}
                  {!control.options && (
                    <output htmlFor={id}>{config.parameters[control.key]}</output>
                  )}
                </label>
                {control.options ? (
                  <select
                    id={id}
                    value={config.parameters[control.key]}
                    aria-describedby={id + "-help"}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        parameters: {
                          ...config.parameters,
                          [control.key]: e.target.value,
                        },
                      })
                    }
                  >
                    {control.options.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="range"
                    id={id}
                    min={control.min}
                    max={control.max}
                    step={control.step}
                    value={config.parameters[control.key]}
                    aria-describedby={id + "-help"}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        parameters: {
                          ...config.parameters,
                          [control.key]: Number(e.target.value),
                        },
                      })
                    }
                  />
                )}
                <p id={id + "-help"} className="small-copy">
                  {control.help}
                </p>
              </div>
            );
          })}
        </div>
        <div className="bias-run-controls">
          <div>
            <label htmlFor="bias-seed">Random seed</label>
            <input
              id="bias-seed"
              type="text"
              inputMode="numeric"
              value={seedText}
              maxLength={10}
              aria-invalid={!seedValid}
              aria-describedby="bias-seed-help"
              onChange={(e) => changeSeed(e.target.value)}
            />
            <p id="bias-seed-help" className="small-copy">
              Whole number 1–{MAX_SEED}.{" "}
              {seedValid
                ? "Same seed + controls + model version = same results."
                : "Enter a valid seed to apply it. The last valid seed is retained."}
            </p>
          </div>
          <div className="bias-actions">
            <button
              className="button button-secondary"
              onClick={() => setRevision((v) => v + 1)}
            >
              Replay same seed
            </button>
            <button
              className="button button-secondary"
              onClick={() => {
                const s = config.seed === MAX_SEED ? 1 : config.seed + 1;
                onChange({ ...config, seed: s });
                setSeedText(String(s));
              }}
            >
              Next seed
            </button>
            <button className="button button-secondary" onClick={reset}>
              Reset experiment
            </button>
            <button
              className="button button-secondary"
              disabled={!simulation.busy}
              onClick={simulation.cancel}
            >
              Cancel run
            </button>
          </div>
        </div>
        <p role="status" className="bias-run-status">
          {simulation.busy
            ? "Calculating locally…"
            : (simulation.message ?? "Results ready.")}
        </p>
        {simulation.message && (
          <p>Replay or reset this experiment. Your accepted dataset is separate.</p>
        )}
      </section>
      <section id="bias-step-3" className="bias-step" aria-busy={simulation.busy}>
        <p className="eyebrow">03 / READ THE RESULTS</p>
        <h3>Observe</h3>
        {simulation.result ? (
          <>
            <p className="bias-applied">
              {simulation.ready ? "Applied run" : "Previous completed run"} · seed{" "}
              {simulation.result.config.seed} · model {simulation.result.version}
              {!simulation.ready &&
                " · shown for comparison; the current controls are not applied"}
            </p>
            <ExperimentDisplay result={simulation.result} />
          </>
        ) : (
          <p>Results will appear when the local simulation finishes.</p>
        )}
      </section>
      <section id="bias-step-4" className="bias-step">
        <p className="eyebrow">04 / MAKE THE ASSUMPTIONS VISIBLE</p>
        <h3>Explain</h3>
        {d.explanation.map((p) => (
          <p key={p}>{p}</p>
        ))}
        {simulation.result && (
          <div className="bias-equations">
            <h4>Applied data-generating process</h4>
            {simulation.result.equations.map((e) => (
              <p key={e}>{e}</p>
            ))}
            {simulation.result.diagram && (
              <CausalDiagram diagram={simulation.result.diagram} />
            )}
          </div>
        )}
        <h4>Assumptions</h4>
        <ul>
          {d.assumptions.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
        <h4>Limits of this model</h4>
        <ul>
          {d.limitations.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
        <h4>Read further</h4>
        <ul>
          {d.references.map((ref) => (
            <li key={ref.url}>
              <a href={ref.url} target="_blank" rel="noreferrer">
                {ref.title} ↗
              </a>
            </li>
          ))}
        </ul>
        <p className="small-copy">
          Teaching models and explanations need educator review before classroom
          assessment. Synthetic results are not real-world empirical evidence.
        </p>
      </section>
      <section id="bias-step-5" className="bias-step">
        <p className="eyebrow">05 / TAKE THE REASONING WITH YOU</p>
        <h3>Reflect</h3>
        <label htmlFor="bias-reflection">{d.reflection}</label>
        <textarea
          id="bias-reflection"
          rows={3}
          maxLength={1000}
          value={notes.reflection}
          onChange={(e) => onNotes({ ...notes, reflection: e.target.value })}
          placeholder="What changed your thinking? (optional)"
        />
        <p className="small-copy">
          Try a second setting and compare it with your prediction. There is no automatic
          score.
        </p>
      </section>
    </div>
  );
}
const subscribeLesson = (callback: () => void) => {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
};
export function BiasExplorer() {
  const hash = useSyncExternalStore(
    subscribeLesson,
    () => window.location.hash,
    () => "",
  );
  const [choice, setChoice] = useState<ExperimentId | null>(null);
  const selected =
    choice ?? experiments.find((e) => hash === `#experiment-${e.id}`)?.id ?? "simpson";
  const setSelected = setChoice;
  const [configs, setConfigs] = useState<Record<string, ExperimentConfig>>({}),
    [notes, setNotes] = useState<Record<string, Notes>>({}),
    workbench = useRef<HTMLDivElement>(null);
  const config = configs[selected] ?? initialConfig(selected);
  const choose = (id: ExperimentId) => {
    setSelected(id);
    requestAnimationFrame(() => {
      workbench.current?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
      workbench.current?.scrollIntoView({ block: "start", behavior: "instant" });
    });
  };
  return (
    <div className="shell bias-shell">
      <div className="breadcrumbs">
        <Link href="/#lab">The lab</Link>
        <span aria-hidden="true">/</span>
        <span>Bias Explorer</span>
      </div>
      <div className="bias-intro">
        <PageIntro eyebrow="QUESTION THE FIRST IMPRESSION" title="Bias Explorer">
          <p>
            Change the conditions.
            <br />
            See how the conclusion changes.
          </p>
        </PageIntro>
        <div className="bias-intro-note">
          <span className="local-badge">LOCAL · SYNTHETIC · REPRODUCIBLE</span>
          <p>
            Eight experiments in statistical reasoning. Make a prediction, change one
            condition, and explain what you observe.
          </p>
        </div>
      </div>
      <Notice title="A safe place to experiment">
        <p>
          These models use invented data. Your accepted dataset stays separate in Dataset
          Doctor and Visualization Studio. Notes and simulations remain in browser memory
          and clear on reload.
        </p>
      </Notice>
      <section
        className="bias-library"
        aria-labelledby="bias-library-title"
        role="region"
      >
        <div className="bias-library-heading">
          <h2 id="bias-library-title">Choose an experiment</h2>
          <p>8 lessons · no account · no score</p>
        </div>
        <div className="bias-library-grid">
          {experiments.map((e, i) => (
            <button
              type="button"
              key={e.id}
              aria-pressed={selected === e.id}
              onClick={() => choose(e.id)}
              className="bias-library-card"
            >
              <span className="mono">
                {String(i + 1).padStart(2, "0")} / {e.difficulty}
              </span>
              <strong>{e.title}</strong>
              <span>{e.objectives[0]}</span>
              <span aria-hidden="true" className="bias-card-arrow">
                ↗
              </span>
            </button>
          ))}
        </div>
      </section>
      <div ref={workbench} className="bias-workbench-anchor">
        <Workbench
          key={selected}
          config={config}
          onChange={(c) => setConfigs((p) => ({ ...p, [selected]: c }))}
          notes={notes[selected] ?? { prediction: "", reflection: "" }}
          onNotes={(n) => setNotes((p) => ({ ...p, [selected]: n }))}
        />
      </div>
      <aside className="bias-footer-note">
        <p>Good research leaves room for a second look.</p>
        <Link href="/visualization-studio">Return to Visualization Studio →</Link>
      </aside>
    </div>
  );
}
