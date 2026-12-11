"use client";
import { useEffect, useMemo, useRef, useState, useId } from "react";
import Link from "next/link";
import { PageIntro, Notice } from "@/components/ui/primitives";
import { DatasetUpload } from "@/features/dataset/upload";
import { useDataset } from "@/features/dataset/session-provider";
import { useEvidenceSession } from "./session-provider";
import {
  claimChoices,
  studyChoices,
  sourceChoices,
  findingLabels,
} from "@/content/evidence-fields";
import { statisticalMethods } from "@/content/statistical-methods";
import { datasetEvidence, analysisVariables } from "@/lib/evidence/registry";
import { evidenceRules, evaluateEvidence, primaryEffect } from "@/lib/evidence/engine";
import { demonstration, demonstrationScenarios } from "@/lib/evidence/scenarios";
import { evaluationExport } from "@/lib/evidence/export";
import { evaluationKey } from "@/lib/evidence/session";
import { emptyReflection } from "@/lib/evidence/defaults";
import { formatValue } from "@/lib/visualization/svg";
import type {
  EvaluationInput,
  EvidenceEvaluation,
  ReflectionResponses,
  ResearchClaim,
  FindingStatus,
} from "@/types/evidence";
function SelectField({
  label,
  value,
  options,
  change,
}: {
  label: string;
  value: string;
  options: readonly (readonly [string, string])[];
  change: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="evidence-field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(e) => change(e.target.value)}>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </div>
  );
}
function TextField({
  label,
  value,
  change,
  small = false,
}: {
  label: string;
  value: string;
  change: (value: string) => void;
  small?: boolean;
}) {
  const id = useId();
  return (
    <div className="evidence-field">
      <label htmlFor={id}>{label}</label>
      {small ? (
        <input
          id={id}
          maxLength={500}
          value={value}
          onChange={(e) => change(e.target.value)}
        />
      ) : (
        <textarea
          id={id}
          rows={3}
          maxLength={2000}
          value={value}
          onChange={(e) => change(e.target.value)}
        />
      )}
    </div>
  );
}
const studyLabels: Record<keyof typeof studyChoices, string> = {
  study: "Study design assertion",
  sampling: "Sampling procedure",
  units: "Independence of research units",
  randomAssignment: "Random assignment",
  temporalOrder: "Cause-before-outcome ordering",
  identification: "Causal identification strategy",
  confounding: "Potential confounding",
  reverseCausation: "Reverse causation",
  selection: "Selection bias",
  precisionReviewed: "Precision for this research question",
  measurementReviewed: "Measurement review",
};
const sourceLabels: Record<keyof typeof sourceChoices, string> = {
  reliability: "Source documentation review",
  populationFit: "Sample versus intended population",
  temporalFit: "Temporal coverage fit",
  geographicFit: "Geographic coverage fit",
};
function EvidenceSummary({ input }: { input: EvaluationInput }) {
  const record = input.evidence.find((r) => r.id === input.claim.analysisId);
  const a = record?.analysis;
  return (
    <div className="evidence-summary" data-testid="evidence-snapshot">
      <h3>What this evaluation can trace</h3>
      <dl className="evidence-facts">
        <div>
          <dt>Dataset identity / profile version</dt>
          <dd>
            {input.dataset
              ? `${input.dataset.id} / ${input.dataset.methodVersion}`
              : "No accepted dataset"}
          </dd>
        </div>
        <div>
          <dt>Evidence origin</dt>
          <dd>
            {input.mode === "demonstration"
              ? "Isolated synthetic demonstration"
              : input.dataset?.source.kind === "synthetic"
                ? "Computed from a synthetic learning example"
                : "Computed module summaries; source authenticity unverified"}
          </dd>
        </div>
        <div>
          <dt>Analysis revision</dt>
          <dd>
            {input.claim.analysisId || "None selected"}
            {record
              ? ` · ${record.status === "current" && record.datasetId === input.dataset?.id ? "current computed evidence" : "stale evidence"}`
              : " · unavailable binding"}
          </dd>
        </div>
        <div>
          <dt>Included / source observations</dt>
          <dd>{a ? `${a.counts.included} / ${a.counts.total}` : "Unavailable"}</dd>
        </div>
      </dl>
      {a && (
        <>
          <p>
            Exclusions: missing required values {a.counts.missing}; invalid numeric values{" "}
            {a.counts.invalid}; outside selected groups {a.counts.filtered}. Source values
            remain unchanged.
          </p>
          <details>
            <summary>Computed estimates, intervals and applied configuration</summary>
            <div
              className="evidence-table"
              role="region"
              tabIndex={0}
              aria-label="Bound analysis estimates"
            >
              <table>
                <thead>
                  <tr>
                    <th scope="col">Computed measure</th>
                    <th scope="col">Value / availability</th>
                  </tr>
                </thead>
                <tbody>
                  {a.measures.map((m) => (
                    <tr key={m.id}>
                      <th scope="row">{m.label}</th>
                      <td>
                        {m.value.available
                          ? `${m.qualifier ?? ""}${formatValue(m.value.value)}`
                          : `Unavailable: ${m.value.reason}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div
              className="evidence-table"
              role="region"
              tabIndex={0}
              aria-label="Bound analysis intervals"
            >
              <table>
                <thead>
                  <tr>
                    <th scope="col">Estimand</th>
                    <th scope="col">Level</th>
                    <th scope="col">Bounds / availability</th>
                  </tr>
                </thead>
                <tbody>
                  {a.intervals.map((v, i) => (
                    <tr key={i}>
                      <th scope="row">{v.estimand}</th>
                      <td>{v.level * 100}%</td>
                      <td>
                        {v.bounds.available
                          ? `${formatValue(v.bounds.value.lower)} to ${formatValue(v.bounds.value.upper)}`
                          : v.bounds.reason}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <pre tabIndex={0} role="region" aria-label="Applied analysis configuration">
              {JSON.stringify(a.config, null, 2)}
            </pre>
            <p>
              Included logical data rows (header excluded):{" "}
              {a.includedRows.slice(0, 20).join(", ")}
              {a.includedRows.length > 20
                ? ` … ${a.includedRows.length} total; the report preserves all included row indices.`
                : ""}
            </p>
            <p>
              Excluded logical data rows:{" "}
              {a.excludedRows.length ? a.excludedRows.slice(0, 20).join(", ") : "None"}
              {a.excludedRows.length > 20
                ? ` … ${a.excludedRows.length} total; all excluded row indices are preserved in reports.`
                : ""}
            </p>
            <p>
              Rows are logical CSV records, not physical line numbers. Excluded rows are
              accounted for by mutually exclusive reasons; individual excluded raw records
              remain in Dataset Doctor.
            </p>
          </details>
          <details>
            <summary>Recorded assumptions, warnings and limits</summary>
            {a.assumptions.map((v) => (
              <div key={v.id}>
                <h4>
                  {v.title} ·{" "}
                  {v.kind === "observed"
                    ? "observed computation"
                    : "student design/model information"}
                </h4>
                <p>{v.detail}</p>
              </div>
            ))}
            <ul>
              {[...a.warnings, ...a.limitations].map((v, i) => (
                <li key={i}>{v}</li>
              ))}
            </ul>
          </details>
        </>
      )}
    </div>
  );
}
function EvaluationPanel({
  input,
  reflection,
  changeReflection,
}: {
  input: EvaluationInput;
  reflection: ReflectionResponses;
  changeReflection: (v: ReflectionResponses) => void;
}) {
  const key = evaluationKey(input);
  const { publishEvaluation } = useEvidenceSession();
  const [applied, setApplied] = useState<{
      key: string;
      result: EvidenceEvaluation;
      ms: number;
    } | null>(null),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("Confirm the structured inputs, then evaluate."),
    [filter, setFilter] = useState("attention"),
    [offset, setOffset] = useState(0);
  const generation = useRef(0),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    urls = useRef(new Set<string>());
  useEffect(() => {
    const active = urls.current;
    return () => {
      if (timer.current) clearTimeout(timer.current);
      for (const url of active) URL.revokeObjectURL(url);
      active.clear();
    };
  }, []);
  const current = applied?.key === key;
  const run = () => {
    const epoch = ++generation.current;
    setBusy(true);
    setMessage("Evaluating the structured evidence locally…");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (epoch !== generation.current) return;
      try {
        const start = performance.now(),
          result = evaluateEvidence(input);
        setApplied({ key, result, ms: performance.now() - start });
        if (input.mode === "research") publishEvaluation(result);
        setOffset(0);
        setMessage("Evaluation ready. Review each finding within its stated scope.");
      } catch {
        setApplied(null);
        setMessage(
          "This evaluation could not be completed safely. Review the supported selections and evidence references, then try again.",
        );
      } finally {
        setBusy(false);
        timer.current = null;
      }
    }, 0);
  };
  const download = (format: "json" | "csv" | "text") => {
    if (!current || !applied || busy) return;
    try {
      const file = evaluationExport(applied.result, reflection, format),
        url = URL.createObjectURL(new Blob([file.text], { type: file.mime }));
      urls.current.add(url);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = file.filename;
      anchor.click();
      setTimeout(() => {
        URL.revokeObjectURL(url);
        urls.current.delete(url);
      }, 1000);
      setMessage(
        "Prepared a local report. Review private claims and derived summaries before sharing.",
      );
    } catch {
      setMessage(
        "The report could not be prepared safely. Review the inputs and try again.",
      );
    }
  };
  const findings =
    applied?.result.findings.filter((f) =>
      filter === "all" || filter === "attention"
        ? filter === "all" ||
          ["concern", "information", "inconsistent"].includes(f.status)
        : f.status === filter,
    ) ?? [];
  return (
    <section
      className="stats-stage evidence-evaluation"
      aria-labelledby="evidence-evaluate"
      role="region"
    >
      <p className="eyebrow">04 / INVESTIGATE THE CONNECTIONS</p>
      <h2 id="evidence-evaluate">Evaluate with visible reasons</h2>
      <p>
        These checks compare structured choices and computed summaries. They do not
        understand unrestricted prose, certify a study, or generate your conclusion.
        “Consistent” applies only to a rule’s stated scope.
      </p>
      <div className="evidence-actions">
        <button className="button button-primary" onClick={run}>
          Evaluate structured claim
        </button>
        <button
          className="button button-secondary"
          disabled={!busy}
          onClick={() => {
            generation.current++;
            if (timer.current) clearTimeout(timer.current);
            timer.current = null;
            setBusy(false);
            setMessage("Evaluation canceled. The dataset and claim remain unchanged.");
          }}
        >
          Cancel evaluation
        </button>
      </div>
      <p role="status" data-testid="evidence-status">
        {message}
      </p>
      {applied && (
        <div className="evidence-results" data-testid="evidence-results">
          <p
            className={current ? "evidence-current" : "evidence-stale"}
            data-testid="evaluation-currency"
          >
            {current
              ? "Current applied evaluation"
              : "Previous evaluation — stale. Inputs or evidence changed; evaluate again before exporting."}
          </p>
          <p className="mono">
            ENGINE {applied.result.engineVersion} · {applied.result.findings.length}{" "}
            SCOPED RULE FINDINGS · NO OVERALL SCORE
          </p>
          <div className="evidence-counts">
            {(Object.keys(findingLabels) as FindingStatus[]).map((status) => (
              <div key={status}>
                <span>{findingLabels[status]}</span>
                <strong>
                  {applied.result.findings.filter((f) => f.status === status).length}
                </strong>
              </div>
            ))}
          </div>
          <p>
            <Link href="/research-readiness">
              Continue to Research Readiness with these session outputs
            </Link>
          </p>
          <p className="small-copy">
            Counts organize findings; they are not a quality rating, a pass percentage or
            evidence that a study is valid. Estimate text uses five significant digits
            (four in scientific notation). Rules use full stored precision; numeric values
            in reports retain that precision.
          </p>
          <EvidenceSummary input={applied.result.input} />
          <div className="evidence-filter">
            <SelectField
              label="Filter rule findings"
              value={filter}
              options={[
                ["attention", "Concerns and missing information"],
                ["all", "All scoped findings"],
                ...Object.entries(findingLabels),
              ]}
              change={(v) => {
                setFilter(v);
                setOffset(0);
              }}
            />
            <span>{findings.length} matching findings</span>
          </div>
          <div className="evidence-findings">
            {findings.slice(offset, offset + 8).map((f) => {
              const rule = evidenceRules.find((r) => r.id === f.ruleId)!;
              return (
                <article
                  className="evidence-finding"
                  key={f.ruleId}
                  data-rule={f.ruleId}
                  data-status={f.status}
                >
                  <div className="evidence-finding-heading">
                    <p className="mono">
                      {f.ruleId} · v{f.ruleVersion} · {rule.category}
                    </p>
                    <span className={"evidence-state state-" + f.status}>
                      {findingLabels[f.status]}
                    </span>
                  </div>
                  <h3>{rule.title}</h3>
                  <p>
                    <strong>Observed: </strong>
                    {f.observed}
                  </p>
                  <details>
                    <summary>Why this matters and what to investigate</summary>
                    <h4>Why it matters</h4>
                    <p>{rule.explanation}</p>
                    <h4>Information still needed</h4>
                    <p>
                      {f.missing.length
                        ? f.missing.join(" ")
                        : "No additional input is requested by this narrow check; broader limitations still apply."}
                    </p>
                    <h4>Investigate next</h4>
                    <p>{rule.investigate}</p>
                    <Link href={rule.module}>Open the related learning workspace</Link>
                    <h4>Scope and limits</h4>
                    <p>{rule.limitation}</p>
                    <p className="small-copy">
                      Evidence references: {f.evidenceRefs.join(" · ")}
                    </p>
                    <ul>
                      {rule.sources.map((s) => (
                        <li key={s.url}>
                          <a href={s.url} target="_blank" rel="noreferrer">
                            {s.title}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </details>
                </article>
              );
            })}
          </div>
          {!findings.length && (
            <p>No findings match this filter. This is not methodological approval.</p>
          )}
          {findings.length > 8 && (
            <div className="bias-pagination">
              <button
                disabled={offset === 0}
                onClick={() => setOffset(Math.max(0, offset - 8))}
              >
                Previous findings
              </button>
              <span>
                {offset + 1}–{Math.min(offset + 8, findings.length)} of {findings.length}
              </span>
              <button
                disabled={offset + 8 >= findings.length}
                onClick={() => setOffset(offset + 8)}
              >
                Next findings
              </button>
            </div>
          )}
          <details className="evidence-trace">
            <summary>Evidence-to-claim traceability</summary>
            <p>
              Computed summaries, unknown information and student assertions are separate
              inputs. Each row identifies the references used; the detailed finding states
              the narrower trigger. No source authenticity or design assertion is
              independently verified.
            </p>
            <div
              className="evidence-table"
              role="region"
              aria-label="Evidence to claim traceability"
              tabIndex={0}
            >
              <table>
                <thead>
                  <tr>
                    <th scope="col">Rule / version</th>
                    <th scope="col">Status</th>
                    <th scope="col">Evidence references</th>
                    <th scope="col">Declared rule inputs</th>
                  </tr>
                </thead>
                <tbody>
                  {applied.result.findings.map((f) => (
                    <tr key={f.ruleId}>
                      <th scope="row">
                        {f.ruleId} / {f.ruleVersion}
                      </th>
                      <td>{findingLabels[f.status]}</td>
                      <td>{f.evidenceRefs.join("; ")}</td>
                      <td>
                        {evidenceRules
                          .find((r) => r.id === f.ruleId)!
                          .requiredInputs.join("; ")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
          <p className="small-copy">
            Evaluation time: {applied.ms.toFixed(1)} ms locally. Timing is not a
            scientific result or a device-performance guarantee.
          </p>
        </div>
      )}
      <details className="evidence-reflect" open={!!applied}>
        <summary>Reflect and plan an investigation</summary>
        <p>
          Write your own reasoning. These responses remain private session text and are
          not interpreted by the rules.
        </p>
        {(
          [
            ["investigate", "What information will you investigate next?"],
            [
              "alternatives",
              "Which alternative explanation could change your interpretation?",
            ],
            ["revise", "How might you narrow the claim after reviewing the evidence?"],
          ] as const
        ).map(([k, label]) => (
          <TextField
            key={k}
            label={label}
            value={reflection[k]}
            change={(v) => changeReflection({ ...reflection, [k]: v })}
          />
        ))}
      </details>
      <div className="evidence-export">
        <h3>Keep a transparent local record</h3>
        <p>
          Reports contain the structured claim, private assertions/reflections, selected
          computed summaries, included logical row indices, rule definitions, findings,
          limits and reproducibility information. No filename, raw dataset table, grade or
          generated conclusion is included. Review before sharing. Reload or Clear session
          discards unsaved research.
        </p>
        <div className="evidence-actions">
          {(["json", "csv", "text"] as const).map((format) => (
            <button
              className="button button-secondary"
              key={format}
              disabled={!current || busy}
              onClick={() => download(format)}
            >
              Download evidence {format.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
function ResearchWorkspace() {
  const [resetCount, setResetCount] = useState(0);
  const { dataset } = useDataset(),
    { records, draft, setDraft, reset } = useEvidenceSession();
  const { claim, study, source, reflection } = draft;
  const profile = useMemo(() => (dataset ? datasetEvidence(dataset) : null), [dataset]);
  const selected = records.find((r) => r.id === claim.analysisId)?.analysis;
  const input: EvaluationInput = {
    schemaVersion: "1.0",
    mode: "research",
    scenarioId: null,
    dataset: profile,
    claim,
    study,
    source,
    evidence: records.filter((r) => r.id === claim.analysisId || r.id === claim.chartId),
  };
  const update = (patch: Partial<ResearchClaim>) =>
    setDraft({
      ...draft,
      ...(["variables", "method", "analysisId"].some((k) => k in patch)
        ? {
            study: {
              ...study,
              precisionReviewed: "unknown",
              measurementReviewed: "unknown",
              confounding: "unknown",
              reverseCausation: "unknown",
              selection: "unknown",
              identification: "unknown",
              temporalOrder: "unknown",
              strategyNotes: "",
            },
          }
        : {}),
      ...(["population", "scope"].some((k) => k in patch)
        ? {
            source: {
              ...source,
              populationFit: "unknown",
              temporalFit: "unknown",
              geographicFit: "unknown",
            },
          }
        : {}),
      claim: {
        ...claim,
        ...patch,
        ...("meaningConfirmed" in patch ? {} : { meaningConfirmed: false }),
      },
    });
  return (
    <>
      <section className="stats-stage" aria-labelledby="evidence-claim" role="region">
        <p className="eyebrow">01 / SAY WHAT YOU MEAN</p>
        <h2 id="evidence-claim">Build a structured claim</h2>
        <p>
          Free text records your words. The controls define what the rules evaluate; they
          do not search your writing for hidden meanings.
        </p>
        <TextField
          small
          label="Research question"
          value={claim.question}
          change={(question) => update({ question })}
        />
        <TextField
          small
          label="Intended population"
          value={claim.population}
          change={(population) => update({ population })}
        />
        <TextField
          label="Intended research claim"
          value={claim.statement}
          change={(statement) => update({ statement })}
        />
        <div className="evidence-form-grid">
          {(["category", "direction", "scope", "context"] as const).map((k) => (
            <SelectField
              key={k}
              label={
                {
                  category: "Claim category",
                  direction: "Claimed direction",
                  scope: "Generalization scope",
                  context: "Purpose of this claim",
                }[k]
              }
              value={claim[k]}
              options={claimChoices[k]}
              change={(v) => update({ [k]: v })}
            />
          ))}
          <SelectField
            label="Relevant analysis method"
            value={claim.method}
            options={[
              ["none", "Not selected"],
              ...statisticalMethods.map((m) => [m.id, m.name] as const),
            ]}
            change={(v) => update({ method: v as ResearchClaim["method"] })}
          />
        </div>
        <details
          className="evidence-variables"
          open={!!dataset && claim.variables.length === 0}
        >
          <summary>Variables of interest ({claim.variables.length} selected)</summary>
          <p>
            Include measurements/categories and any analyzed grouping variable. Pair-ID
            metadata is shown in the analysis record rather than treated as an outcome.
          </p>
          <div className="evidence-variable-grid">
            {profile?.columns.map((c) => (
              <label key={c.id}>
                <input
                  type="checkbox"
                  checked={claim.variables.includes(c.id)}
                  onChange={() =>
                    update({
                      variables: claim.variables.includes(c.id)
                        ? claim.variables.filter((id) => id !== c.id)
                        : [...claim.variables, c.id],
                    })
                  }
                />
                <span>
                  {c.name}{" "}
                  <small>
                    ({c.type}; {c.id})
                  </small>
                </span>
              </label>
            )) ?? <p>Load a dataset to select variables.</p>}
          </div>
        </details>
        <TextField
          label="Known research limitations"
          value={claim.limitations}
          change={(limitations) => update({ limitations })}
        />
        <details>
          <summary>Optional private notes</summary>
          <TextField
            label="Claim notes (not semantically evaluated)"
            value={claim.notes}
            change={(notes) => update({ notes })}
          />
        </details>
        <label className="evidence-confirm">
          <input
            type="checkbox"
            checked={claim.meaningConfirmed}
            onChange={(e) => update({ meaningConfirmed: e.target.checked })}
          />
          <span>
            I confirm that the structured category, variables, direction, method and scope
            express my intended meaning. This is my assertion, not scientific approval.
          </span>
        </label>
      </section>
      <section
        id="evidence-registry"
        className="stats-stage"
        aria-labelledby="evidence-registry-title"
        role="region"
      >
        <p className="eyebrow">02 / SELECT AN EXPLICIT REVISION</p>
        <h2 id="evidence-registry-title">Connect the evidence</h2>
        <p>
          Run Statistics Lab and build a Studio chart on this same accepted dataset. Up to
          eight bounded output snapshots remain in this browser session; the previous
          revision is marked stale when settings change. Selecting newer evidence is
          always explicit. Replacing the accepted dataset resets design/source assertions.
          Changing the bound method or variables resets dependent review confirmations.
        </p>
        <p>
          <Link href="/statistics-lab">Open Statistics Lab</Link> ·{" "}
          <Link href="/visualization-studio">Open Visualization Studio</Link> ·{" "}
          <Link href="/dataset-doctor">Inspect Dataset Doctor</Link>
        </p>
        <div className="evidence-form-grid">
          <SelectField
            label="Analysis evidence revision"
            value={claim.analysisId}
            options={[
              ["", "Choose a computed analysis"],
              ...(claim.analysisId && !records.some((r) => r.id === claim.analysisId)
                ? [
                    [
                      claim.analysisId,
                      claim.analysisId + " — no longer available",
                    ] as const,
                  ]
                : []),
              ...records
                .filter((r) => r.kind === "analysis")
                .map(
                  (r) => [r.id, `${r.id} · ${r.analysis?.method} · ${r.status}`] as const,
                ),
            ]}
            change={(analysisId) => update({ analysisId })}
          />
          <SelectField
            label="Optional chart evidence revision"
            value={claim.chartId}
            options={[
              ["", "No chart selected"],
              ...(claim.chartId && !records.some((r) => r.id === claim.chartId)
                ? [[claim.chartId, claim.chartId + " — no longer available"] as const]
                : []),
              ...records
                .filter((r) => r.kind === "chart")
                .map(
                  (r) => [r.id, `${r.id} · ${r.chart?.spec.kind} · ${r.status}`] as const,
                ),
            ]}
            change={(chartId) => update({ chartId })}
          />
        </div>
        {selected && (
          <>
            <button
              className="button button-secondary"
              onClick={() =>
                update({
                  method: selected.method,
                  variables: analysisVariables(selected),
                })
              }
            >
              Use the bound method and variable identities
            </button>
            <p>
              Direction refers to{" "}
              {primaryEffect(selected)?.label ?? "the named supported estimand"}; Welch
              uses the recorded A−B order and paired analysis uses X−Y. Confirm that these
              match your claim.
            </p>
          </>
        )}
        {!records.length ? (
          <div className="evidence-empty">
            <h3>No module output has been recorded yet.</h3>
            <p>
              Apply an analysis in Statistics Lab. Demonstrations below stay separate and
              cannot be attached as empirical evidence.
            </p>
          </div>
        ) : (
          <details>
            <summary>Session evidence registry ({records.length} records)</summary>
            <div
              className="evidence-table"
              role="region"
              aria-label="Session evidence registry"
              tabIndex={0}
            >
              <table>
                <thead>
                  <tr>
                    <th scope="col">Reference / revision</th>
                    <th scope="col">Computed origin</th>
                    <th scope="col">Dataset / contract</th>
                    <th scope="col">Currency</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((r) => (
                    <tr key={r.id}>
                      <th scope="row">
                        {r.id} / {r.revision}
                      </th>
                      <td>
                        {r.kind}: {r.analysis?.method ?? r.chart?.spec.kind}
                      </td>
                      <td>
                        {r.datasetId} /{" "}
                        {r.analysis?.schemaVersion ?? r.chart?.methodVersion}
                      </td>
                      <td>
                        {r.status}: {r.reason}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        )}
        <EvidenceSummary input={input} />
      </section>
      <section className="stats-stage" aria-labelledby="evidence-design" role="region">
        <p className="eyebrow">03 / DOCUMENT WHAT THE CSV CANNOT SHOW</p>
        <h2 id="evidence-design">Design, provenance and interpretation</h2>
        <p>
          All controls below are student assertions or unknown information. Documentation
          is evidence to review, not independent verification. An unknown answer does not
          imply wrongdoing.
        </p>
        <details>
          <summary>Research-design and causal reasoning</summary>
          <div className="evidence-form-grid">
            {Object.entries(studyChoices).map(([key, options]) => (
              <SelectField
                key={key}
                label={studyLabels[key as keyof typeof studyChoices]}
                value={study[key as keyof typeof studyChoices]}
                options={options}
                change={(value) =>
                  setDraft({ ...draft, study: { ...study, [key]: value } })
                }
              />
            ))}
          </div>
          <TextField
            label="Identification strategy and assumptions to review"
            value={study.strategyNotes}
            change={(strategyNotes) =>
              setDraft({ ...draft, study: { ...study, strategyNotes } })
            }
          />
        </details>
        <details>
          <summary>Dataset source, representation and coverage</summary>
          {(
            [
              ["description", "Dataset provenance and collection procedure"],
              ["samplePopulation", "Documented sample population"],
              ["timeCoverage", "Documented temporal coverage"],
              ["geography", "Documented geographic coverage"],
              ["definitions", "Variable definitions, units and measurement limitations"],
            ] as const
          ).map(([key, label]) => (
            <TextField
              key={key}
              label={label}
              value={source[key]}
              change={(value) =>
                setDraft({ ...draft, source: { ...source, [key]: value } })
              }
            />
          ))}
          <div className="evidence-form-grid">
            {Object.entries(sourceChoices).map(([key, options]) => (
              <SelectField
                key={key}
                label={sourceLabels[key as keyof typeof sourceChoices]}
                value={source[key as keyof typeof sourceChoices]}
                options={options}
                change={(value) =>
                  setDraft({ ...draft, source: { ...source, [key]: value } })
                }
              />
            ))}
          </div>
          <p className="small-copy">
            Source links or descriptions are private text. InsightLab does not fetch them
            or determine source credibility.
          </p>
        </details>
        <details>
          <summary>Statistical meanings, group scope and prediction</summary>
          <div className="evidence-form-grid">
            {(
              [
                "groupConclusion",
                "contrastMatches",
                "pMeaning",
                "nullMeaning",
                "ciMeaning",
                "importance",
                "multiplicity",
                "predictionValidation",
              ] as const
            ).map((key) => (
              <SelectField
                key={key}
                label={
                  {
                    groupConclusion: "Group-claim scope",
                    contrastMatches: "Claimed contrast order",
                    pMeaning: "P-value interpretation",
                    nullMeaning: "Meaning of a nonsignificant result",
                    ciMeaning: "Confidence interval interpretation",
                    importance: "Practical importance",
                    multiplicity: "Analysis-selection strategy",
                    predictionValidation: "Prediction validation",
                  }[key]
                }
                value={claim[key]}
                options={claimChoices[key]}
                change={(value) => update({ [key]: value })}
              />
            ))}
            <SelectField
              label="Declared p-value comparison threshold"
              value={String(claim.alpha)}
              options={[
                ["0.01", "0.01"],
                ["0.05", "0.05"],
                ["0.1", "0.10"],
              ]}
              change={(v) => update({ alpha: Number(v) as ResearchClaim["alpha"] })}
            />
            <TextField
              small
              label="Number of analyses considered"
              value={claim.analysisCount}
              change={(analysisCount) => update({ analysisCount })}
            />
            <TextField
              small
              label="Meaningful magnitude threshold in the primary-effect metric"
              value={claim.meaningfulThreshold}
              change={(meaningfulThreshold) => update({ meaningfulThreshold })}
            />
            <TextField
              small
              label="Prediction target X (regression only)"
              value={claim.predictionX}
              change={(predictionX) => update({ predictionX })}
            />
          </div>
          <p className="small-copy">
            Primary effect:{" "}
            {selected ? primaryEffect(selected)?.label : "select an analysis"}. The
            magnitude threshold is your declared context-specific criterion, never a
            universal InsightLab cutoff. Report its units and rationale.
          </p>
          <TextField
            label="Magnitude threshold rationale and units"
            value={claim.thresholdReason}
            change={(thresholdReason) => update({ thresholdReason })}
          />
        </details>
      </section>
      <EvaluationPanel
        key={(dataset?.id ?? "empty") + resetCount}
        input={input}
        reflection={reflection}
        changeReflection={(value) => setDraft({ ...draft, reflection: value })}
      />
      <button
        className="text-button"
        onClick={() => {
          reset();
          setResetCount((v) => v + 1);
        }}
      >
        Reset claim, design and reflections
      </button>
      <p className="small-copy">
        Resetting does not alter the accepted dataset or computed module outputs.
      </p>
    </>
  );
}
function DemoWorkspace({ id }: { id: string }) {
  const input = useMemo(() => demonstration(id), [id]),
    [reflection, setReflection] = useState(emptyReflection),
    scenario = demonstrationScenarios.find((s) => s.id === id)!;
  return (
    <>
      <Notice title="Synthetic demonstration — separate from your research">
        <p>
          {scenario.focus} These original computed examples are not empirical evidence for
          a real-world claim and cannot enter your research registry.
        </p>
      </Notice>
      <section className="stats-stage" aria-labelledby="demo-title" role="region">
        <h2 id="demo-title">{scenario.title}</h2>
        <p>{scenario.expected}</p>
        <dl className="evidence-facts">
          {[
            ["Category", input.claim.category],
            ["Direction", input.claim.direction],
            ["Scope", input.claim.scope],
            ["Method", input.claim.method],
            ["Null interpretation", input.claim.nullMeaning],
            ["Group scope", input.claim.groupConclusion],
          ].map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <details>
          <summary>Structured demonstration inputs</summary>
          <pre tabIndex={0} role="region" aria-label="Structured demonstration inputs">
            {JSON.stringify(
              { claim: input.claim, study: input.study, source: input.source },
              null,
              2,
            )}
          </pre>
        </details>
      </section>
      <EvaluationPanel
        input={input}
        reflection={reflection}
        changeReflection={setReflection}
      />
    </>
  );
}
export function EvidenceChecker() {
  const { dataset } = useDataset(),
    [mode, setMode] = useState("research");
  return (
    <div className="shell evidence-shell">
      <div className="breadcrumbs">
        <Link href="/#lab">The lab</Link>
        <span aria-hidden="true">/</span>
        <span>Evidence Checker</span>
      </div>
      <PageIntro eyebrow="GIVE EVERY CLAIM A FOUNDATION" title="Evidence Checker">
        <p>
          Connect what you found.
          <br />
          Question what it supports.
        </p>
      </PageIntro>
      <Notice title="Reasoning support, with limits">
        <p>
          Use actual module results and explicit research-design information. Explainable
          rules help you investigate connections; they do not certify research, grade your
          work, or replace educator judgment. Claims and notes stay in browser memory.
        </p>
      </Notice>
      <section className="evidence-mode" aria-label="Evidence workspace selection">
        <SelectField
          label="Evidence workspace"
          value={mode}
          options={[
            ["research", "My research workspace"],
            ...demonstrationScenarios.map(
              (s) => [s.id, "Demonstration: " + s.title] as const,
            ),
          ]}
          change={setMode}
        />
        <p className="small-copy">
          Seven synthetic scenarios illustrate specific reasoning problems. They do not
          overwrite your accepted dataset, claim or registry.
        </p>
      </section>
      {mode === "research" ? (
        <>
          <details className="stats-ingestion" open={!dataset}>
            <summary>
              {dataset
                ? "Choose or replace the dataset"
                : "Start with a local CSV or synthetic learning example"}
            </summary>
            <DatasetUpload idPrefix="evidence" />
          </details>
          <ResearchWorkspace />
        </>
      ) : (
        <DemoWorkspace id={mode} key={mode} />
      )}
      <details className="stats-stage evidence-library">
        <summary>Rule library, versions and limitations ({evidenceRules.length})</summary>
        <p>
          Each rule is a scoped check over explicit inputs. Source references inform these
          original explanations; educator and student testing remain unperformed.
        </p>
        {evidenceRules.map((r) => (
          <details key={r.id}>
            <summary>
              {r.id} · {r.title}
            </summary>
            <p className="mono">
              VERSION {r.version} · {r.category}
            </p>
            <p>{r.explanation}</p>
            <p>
              <strong>Trigger: </strong>
              {r.trigger}
            </p>
            <p>
              <strong>Inputs: </strong>
              {r.requiredInputs.join(", ")}
            </p>
            <p>
              <strong>Applicable methods: </strong>
              {r.methods.join(", ")}
            </p>
            <p>
              <strong>Limits: </strong>
              {r.limitation}
            </p>
            <p>
              <strong>Investigate: </strong>
              {r.investigate}
            </p>
            <ul>
              {r.sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} rel="noreferrer" target="_blank">
                    {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </details>
      <p className="small-copy">
        Independent portfolio project. Classroom/educator validation has not been
        conducted; AI-assisted coursework requires explicit instructor permission.
        Continue to Research Readiness to review this session’s project, evidence and
        remaining work.
      </p>
    </div>
  );
}
