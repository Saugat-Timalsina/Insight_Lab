"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { PageIntro, Notice } from "@/components/ui/primitives";
import { useDataset } from "@/features/dataset/session-provider";
import { useEvidenceSession } from "@/features/evidence/session-provider";
import { useReadinessSession } from "./session-provider";
import { datasetEvidence } from "@/lib/evidence/registry";
import { researchInput } from "@/lib/evidence/session";
import {
  assessReadiness,
  currentBinding,
  presentationPrompts,
  presentationScope,
  reviewCriterion,
  sameContext,
} from "@/lib/readiness/engine";
import { dimensions, journalKinds } from "@/lib/readiness/catalog";
import { readinessDemonstration } from "@/lib/readiness/demonstration";
import {
  readinessExport,
  readinessReport,
  reportDisclosure,
  outputSummary,
} from "@/lib/readiness/report";
import type {
  ReadinessInput,
  ReadinessState,
  Project,
  CriterionAssessment,
  ReviewDecision,
  JournalKind,
} from "@/types/readiness";
function TextField({
  label,
  value,
  change,
  small = false,
  max = 2000,
}: {
  label: string;
  value: string;
  change: (s: string) => void;
  small?: boolean;
  max?: number;
}) {
  const id = useId();
  return (
    <div className="evidence-field">
      <label htmlFor={id}>{label}</label>
      {small ? (
        <input
          id={id}
          value={value}
          maxLength={max}
          onChange={(e) => change(e.target.value)}
        />
      ) : (
        <textarea
          id={id}
          rows={3}
          value={value}
          maxLength={max}
          onChange={(e) => change(e.target.value)}
        />
      )}
    </div>
  );
}
function Choice({
  label,
  value,
  change,
  options,
}: {
  label: string;
  value: string;
  change: (v: string) => void;
  options: readonly (readonly [string, string])[];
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
function Confirm({
  label,
  explanation,
  action,
}: {
  label: string;
  explanation: string;
  action: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="readiness-confirm">
      {open ? (
        <>
          <p>{explanation}</p>
          <div className="evidence-actions">
            <button
              className="button button-secondary"
              onClick={() => {
                action();
                setOpen(false);
              }}
            >
              Confirm {label.toLowerCase()}
            </button>
            <button className="text-button" onClick={() => setOpen(false)}>
              Keep current work
            </button>
          </div>
        </>
      ) : (
        <button className="text-button" onClick={() => setOpen(true)}>
          {label}
        </button>
      )}
    </div>
  );
}
function ReviewCard({
  item,
  input,
  change,
}: {
  item: CriterionAssessment;
  input: ReadinessInput;
  change: (s: ReadinessState) => void;
}) {
  const [note, setNote] = useState(item.review?.note ?? ""),
    [decision, setDecision] = useState<ReviewDecision["decision"]>("reviewed"),
    [message, setMessage] = useState("");
  const c = item.definition;
  return (
    <article className="readiness-criterion" data-testid={c.id}>
      <div className="readiness-card-head">
        <div>
          <span className="mono">
            {c.id} · v{c.version}
          </span>
          <h4>{c.title}</h4>
        </div>
        <span className="readiness-status">{item.status}</span>
      </div>
      <p>{c.purpose}</p>
      <p className="readiness-observation">
        <strong>Automated observation / required input:</strong> {item.observation}
      </p>
      {item.staleReview && (
        <p className="readiness-stale">
          Previous student review is stale. The question, linked evidence or required
          reflection changed. Reassess; the saved note is retained.
        </p>
      )}
      {item.review && (
        <p>
          <strong>Student decision:</strong> {item.review.decision} — {item.review.note}{" "}
          {item.staleReview ? "(historical)" : "(current scope)"}
        </p>
      )}
      <details>
        <summary>Evidence, applicability and review · {c.id}</summary>
        <dl className="readiness-definition">
          <dt>Applies when</dt>
          <dd>
            {c.applicability} Current: {item.applicability}.
          </dd>
          <dt>Required</dt>
          <dd>{c.required}</dd>
          <dt>References</dt>
          <dd>{item.refs.join(", ") || "No output reference yet"}</dd>
          <dt>Next action</dt>
          <dd>
            {c.next} <Link href={c.module}>Open related module</Link>
          </dd>
          <dt>Limit</dt>
          <dd>{c.limitation}</dd>
        </dl>
        {!!item.findings.length && (
          <ul>
            {item.findings.map((f) => (
              <li key={f.ruleId}>
                {f.ruleId} v{f.ruleVersion} · {f.status}: {f.observed}
                {f.missing.length ? ` Missing: ${f.missing.join("; ")}` : ""}
              </li>
            ))}
          </ul>
        )}
        <Choice
          label={`Decision for ${c.id}`}
          value={decision}
          change={(v) => setDecision(v as ReviewDecision["decision"])}
          options={[
            ["reviewed", "Student reviewed"],
            ["investigate", "Needs investigation"],
            ...(item.applicability === "not-applicable"
              ? [["not-applicable", "Confirm not applicable"] as const]
              : []),
          ]}
        />
        <TextField
          label={`Review reason for ${c.id}`}
          value={note}
          max={1000}
          change={setNote}
        />
        <button
          className="button button-secondary"
          onClick={() => {
            try {
              const review = reviewCriterion(input, c.id, decision, note);
              change({
                ...input.state,
                reviews: [
                  ...input.state.reviews.filter((r) => r.criterionId !== c.id),
                  review,
                ],
              });
              setMessage(
                "Review saved for this context. Unresolved findings remain visible.",
              );
            } catch (e) {
              setMessage(e instanceof Error ? e.message : "Review could not be saved.");
            }
          }}
        >
          Save review for {c.id}
        </button>
        <p role="status">{message}</p>
      </details>
    </article>
  );
}
const projectFields: [keyof Project, string][] = [
  ["title", "Project title"],
  ["objectives", "Research objectives"],
  ["hypothesis", "Hypothesis, if appropriate"],
  ["context", "Context and collection notes"],
  ["dataReview", "Data-quality investigation"],
  ["chartReason", "Reason for the chart choices"],
  ["chartReview", "Scales, exclusions and visualization review"],
  ["methodReason", "Reason for the analytical method"],
  ["limitations", "Known research limitations"],
  ["ethics", "Ethical considerations"],
  ["reflection", "Research reflection"],
  ["reproduction", "Plan to reproduce the computation"],
  ["communication", "Communication and audience plan"],
];
function Journal({
  input,
  change,
}: {
  input: ReadinessInput;
  change: (s: ReadinessState) => void;
}) {
  const [kind, setKind] = useState<JournalKind>("decision"),
    [text, setText] = useState(""),
    [message, setMessage] = useState("");
  const b = currentBinding(input),
    scopeCurrent =
      sameContext(input.state.binding, b) && assessReadiness(input).contextCurrent;
  return (
    <section
      id="journal"
      className="stats-stage"
      role="region"
      aria-labelledby="readiness-journal"
    >
      <p className="eyebrow">RETAIN YOUR REASONING</p>
      <h2 id="readiness-journal">Research journal</h2>
      <p>
        Write your own decisions, investigations, alternatives, mentor feedback or
        conclusion. Entries retain their dataset, exact question and linked output
        references. Text is never evaluated for scientific adequacy. Up to 80 entries per
        session.
      </p>
      <Choice
        label="Journal entry kind"
        value={kind}
        change={(v) => setKind(v as JournalKind)}
        options={journalKinds.map((k) => [k, k.replaceAll("-", " ")])}
      />
      <TextField label="Your journal entry" value={text} change={setText} />
      <button
        className="button button-secondary"
        disabled={!scopeCurrent || input.state.journal.length >= 80}
        onClick={() => {
          if (!text.trim()) {
            setMessage("Write an entry before adding it.");
            return;
          }
          const n = input.state.sequence + 1;
          change({
            ...input.state,
            sequence: n,
            journal: [
              ...input.state.journal,
              {
                id: "journal-" + n,
                kind,
                text,
                createdAt: new Date().toISOString(),
                context: { ...input.state.binding! },
                refs: [
                  input.state.binding!.analysisId,
                  input.state.binding!.chartId,
                  input.state.binding!.evaluationId,
                ].filter(Boolean),
                origin: "student-authored",
              },
            ],
          });
          setText("");
          setMessage("Journal entry retained in this browser session.");
        }}
      >
        Add journal entry
      </button>
      {!scopeCurrent && (
        <p>
          Link the project to the current dataset and question before adding context-bound
          entries.
        </p>
      )}
      <p role="status">{message}</p>
      <div className="readiness-journal-list">
        {input.state.journal.map((j) => (
          <article key={j.id} className="readiness-note">
            <h3>
              {j.kind.replaceAll("-", " ")} · {j.id}
            </h3>
            <p className="readiness-authored">{j.text}</p>
            <p className="small-copy">
              Student-authored · {j.createdAt} · {j.context?.datasetId} · question:{" "}
              {j.context?.question}
              <br />
              References: {j.refs.join(", ") || "None"}.{" "}
              {sameContext(j.context, b)
                ? "Same question/dataset; check referenced output currency above."
                : "Historical context: not transferred to the current question/dataset."}
            </p>
            <Confirm
              label={`Delete ${j.id}`}
              explanation="This removes the entry from browser memory. Export first if you need to keep it."
              action={() =>
                change({
                  ...input.state,
                  journal: input.state.journal.filter((v) => v.id !== j.id),
                })
              }
            />
          </article>
        ))}
      </div>
      <Confirm
        label="Reset journal"
        explanation="All journal entries will be removed. Other project information and module evidence remain available. Export your report first if needed."
        action={() => change({ ...input.state, journal: [] })}
      />
    </section>
  );
}
function Presentation({
  input,
  change,
}: {
  input: ReadinessInput;
  change: (s: ReadinessState) => void;
}) {
  const prompts = presentationPrompts(input),
    scope = presentationScope(input);
  return (
    <section
      id="presentation"
      className="stats-stage"
      role="region"
      aria-labelledby="readiness-presentation"
    >
      <p className="eyebrow">EXPLAIN YOUR THINKING</p>
      <h2 id="readiness-presentation">Presentation preparation</h2>
      <p>
        Prompts reflect your selected method, scope and actual unresolved evaluation
        findings. Write and review your own responses. A changed question or evidence
        makes earlier responses historical.
      </p>
      <div className="readiness-prompt-grid">
        {prompts.map((q) => {
          const r = input.state.responses.find((r) => r.id === q.id),
            current = r?.scope === scope;
          const update = (text: string, reviewed: boolean) =>
            change({
              ...input.state,
              responses: [
                ...input.state.responses.filter((r) => r.id !== q.id),
                { id: q.id, text, reviewed, scope },
              ],
            });
          return (
            <article className="readiness-prompt" key={q.id}>
              <TextField
                label={q.question}
                value={r?.text ?? ""}
                change={(text) => update(text, false)}
              />
              <p className="small-copy">
                References: {q.refs.join(", ") || "Student project assertions"}
              </p>
              {r && !current && (
                <p className="readiness-stale">
                  Earlier response: context changed. Edit and review for the current
                  evidence.
                </p>
              )}
              <label className="readiness-check">
                <input
                  type="checkbox"
                  disabled={!r?.text.trim()}
                  checked={!!r?.reviewed && current}
                  onChange={(e) => update(r?.text ?? "", e.target.checked)}
                />
                I reviewed this response against the current linked evidence.
              </label>
            </article>
          );
        })}
      </div>
    </section>
  );
}
function Report({ input }: { input: ReadinessInput }) {
  const [preview, setPreview] = useState<ReturnType<typeof readinessReport> | null>(null),
    [message, setMessage] = useState("");
  const urls = useRef(new Set<string>());
  // The preview is a deliberately frozen report; changes are called out until regenerated.
  const key = JSON.stringify([
    input.state,
    input.evidence.dataset?.id,
    input.evidence.claim,
    input.evidence.study,
    input.evidence.source,
    input.evidence.evidence.map((r) => [r.id, r.revision, r.status]),
    input.evaluations.map((r) => r.id),
    input.evidenceReflection,
  ]);
  const [previewKey, setPreviewKey] = useState("");
  useEffect(() => {
    const active = urls.current;
    return () => {
      for (const u of active) URL.revokeObjectURL(u);
      active.clear();
    };
  }, []);
  const download = (format: "json" | "csv" | "text" | "manifest") => {
    try {
      const file = readinessExport(input, format, new Date().toISOString()),
        url = URL.createObjectURL(new Blob([file.text], { type: file.mime }));
      urls.current.add(url);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.filename;
      a.click();
      setTimeout(() => {
        URL.revokeObjectURL(url);
        urls.current.delete(url);
      }, 1000);
      setMessage(
        "Prepared a local download. Review private text and aggregate summaries before sharing.",
      );
    } catch {
      setMessage(
        "Report could not be generated. Review the project state and try again.",
      );
    }
  };
  return (
    <section
      id="report"
      className="stats-stage readiness-report"
      role="region"
      aria-labelledby="readiness-report"
    >
      <p className="eyebrow">TAKE A TRANSPARENT RECORD</p>
      <h2 id="readiness-report">Report and reproducibility manifest</h2>
      <p>{reportDisclosure}</p>
      <div className="evidence-actions readiness-no-print">
        {(["json", "text", "csv", "manifest"] as const).map((f) => (
          <button key={f} className="button button-secondary" onClick={() => download(f)}>
            Download {f === "manifest" ? "manifest JSON" : f.toUpperCase() + " report"}
          </button>
        ))}
        <button
          className="button button-primary"
          onClick={() => {
            setPreview(readinessReport(input, new Date().toISOString()));
            setPreviewKey(key);
          }}
        >
          Generate report preview
        </button>
      </div>
      <p role="status">{message}</p>
      {preview && (
        <div data-testid="readiness-report-preview">
          <h3>{preview.project.information.title || "Untitled research review"}</h3>
          <p>
            Report v{preview.reportVersion} · Generated {preview.generatedAt} ·{" "}
            {preview.mode}
          </p>
          {previewKey !== key && (
            <p className="readiness-stale" role="status">
              Preview is historical: inputs changed. Generate a new preview before
              printing. Downloads always use the current state.
            </p>
          )}
          <button
            className="text-button readiness-no-print"
            disabled={previewKey !== key}
            onClick={() => window.print()}
          >
            Print current report preview
          </button>
          <pre
            className="readiness-json"
            role="region"
            aria-label="Complete research report preview"
            tabIndex={0}
          >
            {JSON.stringify(preview, null, 2)}
          </pre>
        </div>
      )}
    </section>
  );
}
function Workspace({
  input,
  change,
  bind,
  assertions,
  demo = false,
  onReset,
}: {
  input: ReadinessInput;
  change: (s: ReadinessState) => void;
  bind?: () => void;
  assertions?: React.ReactNode;
  demo?: boolean;
  onReset: () => void;
}) {
  const assessment = useMemo(() => assessReadiness(input), [input]);
  const [projectOpen, setProjectOpen] = useState(!input.state.project.title);
  const [actionsShown, setActionsShown] = useState(6);
  const reviewed = assessment.criteria.filter((c) => c.review && !c.staleReview).length;
  const update = (key: keyof Project, value: string) =>
    change({ ...input.state, project: { ...input.state.project, [key]: value } });
  return (
    <div
      className="readiness-workspace"
      data-testid={demo ? "readiness-demo" : "readiness-research"}
    >
      <section
        className="readiness-overview"
        aria-labelledby="readiness-overview"
        role="region"
      >
        <div>
          <p className="eyebrow">
            {demo ? "ISOLATED SYNTHETIC PROJECT" : "YOUR SESSION WORKSPACE"}
          </p>
          <h2 id="readiness-overview">
            {input.state.project.title || "Build a research review"}
          </h2>
          <p>
            {reviewed} of 24 criteria have a current student review decision. This is a
            record of review activity; it is not a research-validity score.
          </p>
        </div>
        <div className="readiness-overview-stat">
          <strong>
            {assessment.trace.find((t) => t.kind === "evaluation")?.status === "current"
              ? assessment.unresolved.length
              : "—"}
          </strong>
          <span>
            unresolved linked rule findings
            <br />
            {assessment.trace.find((t) => t.kind === "evaluation")?.status === "current"
              ? "Current evaluation"
              : "No current linked evaluation — gaps unknown"}
          </span>
        </div>
      </section>
      <nav className="readiness-nav" aria-label="Readiness workspace">
        <a href="#project">Project</a>
        <a href="#checklist">Eight dimensions</a>
        <a href="#action-plan">Action plan</a>
        <a href="#journal">Journal</a>
        <a href="#presentation">Presentation</a>
        <a href="#report">Report</a>
      </nav>
      <section className="stats-stage" aria-labelledby="readiness-trace" role="region">
        <h2 id="readiness-trace">Evidence trace and currentness</h2>
        <div className="readiness-trace-grid">
          {assessment.trace.map((t) => (
            <article key={t.kind}>
              <h3>{t.kind}</h3>
              <span className="readiness-status">{t.status}</span>
              <p className="mono">{t.id || "Unlinked"}</p>
              <p>{t.reason}</p>
            </article>
          ))}
        </div>
        {bind && (
          <>
            <button
              className="button button-primary"
              disabled={!input.evidence.dataset || !input.evidence.claim.question.trim()}
              onClick={bind}
            >
              Link current question and selected outputs
            </button>
            <p className="small-copy">
              Select chart and analysis revisions and run the evaluation in{" "}
              <Link href="/evidence-checker">Evidence Checker</Link> first. Linking is
              explicit; newer outputs are never adopted automatically.
            </p>
          </>
        )}
        <details>
          <summary>Computed module summaries and selected configurations</summary>
          <p>
            Dataset Doctor counts and diagnostics; applied Studio/Statistics snapshots.
            Stale data are historical, not current support. No raw rows are shown here.
          </p>
          <pre
            className="readiness-json"
            role="region"
            aria-label="Computed readiness evidence summaries"
            tabIndex={0}
          >
            {JSON.stringify(
              {
                dataset: input.evidence.dataset,
                outputs: input.evidence.evidence
                  .filter(
                    (r) =>
                      r.id === input.state.binding?.analysisId ||
                      r.id === input.state.binding?.chartId,
                  )
                  .map(outputSummary),
                evidenceReflection: input.evidenceReflection,
              },
              null,
              2,
            )}
          </pre>
        </details>
      </section>
      <section
        id="project"
        className="stats-stage"
        aria-labelledby="readiness-project"
        role="region"
      >
        <p className="eyebrow">STUDENT ASSERTIONS · NOT INDEPENDENTLY VERIFIED</p>
        <h2 id="readiness-project">Research project</h2>
        <p>
          Everything you enter here is your assertion or reflection. Dataset credibility,
          study design and free-text meaning are not independently verified. Information
          can be revised throughout the workflow.
        </p>
        {assertions}
        <details
          open={projectOpen}
          onToggle={(e) => setProjectOpen(e.currentTarget.open)}
        >
          <summary>Project information and research reflections</summary>
          <div className="readiness-fields">
            {projectFields.map(([k, label]) => (
              <TextField
                key={k}
                label={label}
                value={input.state.project[k]}
                small={k === "title"}
                change={(v) => update(k, v)}
              />
            ))}
            <Choice
              label="Is a prior hypothesis appropriate?"
              value={input.state.project.hypothesisUse}
              change={(v) => update("hypothesisUse", v)}
              options={[
                ["unknown", "Not decided"],
                ["yes", "Yes — a hypothesis is appropriate"],
                ["no", "No — exploratory/descriptive inquiry"],
              ]}
            />
          </div>
        </details>
      </section>
      <section
        id="checklist"
        className="stats-stage"
        aria-labelledby="readiness-checklist"
        role="region"
      >
        <p className="eyebrow">24 ORIGINAL CRITERIA · CHECKLIST VERSION 1.0</p>
        <h2 id="readiness-checklist">Review the eight dimensions</h2>
        <p>
          Computed availability and student review decisions are separate. “Student
          reviewed” records a decision within its exact context. Missing information,
          inconsistencies and concerns remain visible even after review. Not-applicable
          routes are limited to explicit structured conditions.
        </p>
        <div className="readiness-dimensions">
          {dimensions.map((d, n) => (
            <details className="readiness-dimension" key={d.id}>
              <summary>
                <span className="mono">0{n + 1}</span>
                <span>
                  {d.title}
                  <small>{d.description}</small>
                </span>
                <span>
                  {
                    assessment.criteria.filter(
                      (c) =>
                        c.definition.dimension === d.id &&
                        c.status === "Student reviewed",
                    ).length
                  }
                  /3 reviewed
                </span>
              </summary>
              <div>
                {assessment.criteria
                  .filter((c) => c.definition.dimension === d.id)
                  .map((c) => (
                    <ReviewCard
                      key={c.definition.id}
                      item={c}
                      input={input}
                      change={change}
                    />
                  ))}
              </div>
            </details>
          ))}
        </div>
      </section>
      <section
        id="action-plan"
        className="stats-stage"
        aria-labelledby="readiness-actions"
        role="region"
      >
        <p className="eyebrow">DEPENDENCIES BEFORE INTERPRETATION</p>
        <h2 id="readiness-actions">Unresolved concerns and action plan</h2>
        <p>
          Actions are ordered by missing/stale prerequisites, then research workflow
          stage. This is deterministic workflow guidance, not a scientifically verified
          ranking of risk. Student reviews do not resolve methodological concerns.
        </p>
        <details open={assessment.unresolved.length > 0}>
          <summary>
            Actual unresolved Evidence Checker findings ({assessment.unresolved.length})
          </summary>
          {assessment.trace.find((t) => t.kind === "evaluation")?.status !== "current" ? (
            <p>
              No current linked evaluation; methodological gaps are unknown. Evaluate and
              relink before interpreting historical findings.
            </p>
          ) : assessment.unresolved.length ? (
            <ul>
              {assessment.unresolved.map((f) => (
                <li key={f.ruleId}>
                  <strong>
                    {f.ruleId} v{f.ruleVersion} · {f.status}
                  </strong>
                  : {f.observed}{" "}
                  {f.missing.length
                    ? `Information required: ${f.missing.join("; ")}`
                    : ""}{" "}
                  · refs: {f.evidenceRefs.join(", ") || "structured assertions"}
                </li>
              ))}
            </ul>
          ) : (
            <p>
              No unresolved findings within the evaluated rules’ limited scope. This does
              not certify validity.
            </p>
          )}
        </details>
        <ol className="readiness-action-list">
          {assessment.actions.slice(0, actionsShown).map((a) => (
            <li key={a.criterionId}>
              <h3>
                {a.attention}{" "}
                <span className="mono">
                  {a.criterionId} · stage {a.stage}
                </span>
              </h3>
              <p>{a.why}</p>
              <p>
                <strong>Investigate:</strong> {a.investigation}
              </p>
              <p className="small-copy">
                Refs: {a.refs.join(", ") || "Required student information"} · judgment:{" "}
                {a.judgment}
              </p>
              <Link href={a.module}>Go to the relevant module</Link>
            </li>
          ))}
        </ol>
        <p className="small-copy">
          Showing {Math.min(actionsShown, assessment.actions.length)} of{" "}
          {assessment.actions.length} actions. All actions are included in your report.
        </p>
        {actionsShown < assessment.actions.length && (
          <button
            className="button button-secondary"
            onClick={() => setActionsShown((n) => n + 6)}
          >
            Show next six actions
          </button>
        )}
      </section>
      <Journal input={input} change={change} />
      <Presentation input={input} change={change} />
      <Report input={input} />
      <section
        className="stats-stage"
        aria-labelledby="readiness-boundaries"
        role="region"
      >
        <h2 id="readiness-boundaries">Educational alignment and boundaries</h2>
        <p>
          This original checklist draws on general public guidance about questions, data,
          methods, interpretation and communication. The documented public DataJam sources
          include a 2026 high-school guidebook and a 2025–26 community-college guidebook
          alongside live 2026–27 labels and conflicting dates. The current governing
          rubric has not been established. InsightLab is independent and is not affiliated
          with or endorsed by The DataJam. No official weights, grades or compliance
          claims are used.
        </p>
        <p>
          <Link href="/docs">
            Read the documented research workflow and evidence boundaries
          </Link>
          . Source versions and access limits are retained in the project’s public-source
          analysis. No educator validation or demonstrated learning effectiveness is
          claimed.
        </p>
        <Confirm
          label={
            demo ? "Reset isolated demonstration review" : "Reset readiness workspace"
          }
          explanation="This removes this workspace’s project, reviews, journal and presentation responses from browser memory. Export first if needed. Accepted data and other modules are retained."
          action={onReset}
        />
      </section>
    </div>
  );
}
function SharedAssertions() {
  const { draft, setDraft } = useEvidenceSession();
  const updateClaim = (key: "question" | "population", value: string) =>
    setDraft({
      ...draft,
      claim: { ...draft.claim, [key]: value, meaningConfirmed: false },
      ...(key === "population"
        ? {
            source: {
              ...draft.source,
              populationFit: "unknown",
              temporalFit: "unknown",
              geographicFit: "unknown",
            },
          }
        : {}),
    });
  return (
    <details>
      <summary>
        Shared question, population, design and measurement/source assertions
      </summary>
      <p>
        These are the same structured assertions used in Evidence Checker. Edits
        invalidate the applied evaluation. Reconfirm the structured meaning there.
      </p>
      <div className="readiness-fields">
        <TextField
          label="Research question"
          value={draft.claim.question}
          change={(v) => updateClaim("question", v)}
        />
        <TextField
          label="Intended population"
          value={draft.claim.population}
          change={(v) => updateClaim("population", v)}
        />
        <Choice
          label="Study design assertion"
          value={draft.study.study}
          change={(v) =>
            setDraft({
              ...draft,
              study: { ...draft.study, study: v as typeof draft.study.study },
            })
          }
          options={[
            ["unknown", "Unknown"],
            ["observational", "Observational"],
            ["randomized", "Randomized"],
            ["nonrandomized", "Nonrandomized intervention"],
            ["other", "Other"],
          ]}
        />
        {(
          [
            ["description", "Dataset source and provenance"],
            ["samplePopulation", "Sample population description"],
            ["timeCoverage", "Time coverage"],
            ["geography", "Geographic coverage"],
            ["definitions", "Variables and measurement definitions"],
          ] as const
        ).map(([k, label]) => (
          <TextField
            key={k}
            label={label}
            value={draft.source[k]}
            change={(v) => setDraft({ ...draft, source: { ...draft.source, [k]: v } })}
          />
        ))}
      </div>
      <Link href="/evidence-checker">
        Review all structured claim and study choices in Evidence Checker
      </Link>
    </details>
  );
}
export function ResearchReadiness() {
  const { dataset } = useDataset(),
    session = useEvidenceSession(),
    { state, setState, epoch, reset } = useReadinessSession();
  const profile = useMemo(() => (dataset ? datasetEvidence(dataset) : null), [dataset]);
  const input: ReadinessInput = {
    state,
    evidence: {
      ...researchInput(profile, session.draft, session.records),
      evidence: session.records,
    },
    evaluations: session.evaluations,
    evidenceReflection: session.draft.reflection,
    mode: "research",
  };
  const [demoEpoch, setDemoEpoch] = useState(0);
  const [demo, setDemo] = useState<ReadinessInput | null>(null),
    [rebind, setRebind] = useState(false);
  const bind = () => {
    const b = currentBinding(input);
    if (state.binding && !sameContext(state.binding, b)) {
      setRebind(true);
      return;
    }
    setState({ ...state, binding: b });
  };
  return (
    <div className="shell module-page readiness-page">
      <PageIntro eyebrow="06 / RESEARCH READINESS" title="Research Readiness">
        Bring the question, evidence and remaining work into one transparent review. You
        provide the reasoning; InsightLab keeps the connections visible.
      </PageIntro>
      <Notice title="Browser memory only · export before leaving">
        Refresh or closing the tab loses the dataset, project, reviews, journal and
        responses. Local exports are explicit and may contain private text. No accounts,
        AI, tracking or remote storage. A completed checklist is not scientific
        certification.
      </Notice>
      <div className="readiness-mode readiness-no-print">
        <button
          className={demo ? "button button-secondary" : "button button-primary"}
          aria-pressed={!demo}
          onClick={() => setDemo(null)}
        >
          Your research workspace
        </button>
        <button
          className={demo ? "button button-primary" : "button button-secondary"}
          aria-pressed={!!demo}
          onClick={() => {
            if (!demo) setDemo(readinessDemonstration());
          }}
        >
          Open isolated synthetic project
        </button>
      </div>
      {demo ? (
        <>
          <Notice title="Every observation and study assumption in this project is synthetic">
            This original demonstration computes a 36-observation toy shade/temperature
            study using the existing Doctor, Studio, Statistics and Evidence engines. It
            has deliberate missingness, repeated toy records and unresolved methodological
            questions. Your accepted dataset and research workspace stay separate.
          </Notice>
          <details className="stats-stage">
            <summary>Follow the complete synthetic research workflow</summary>
            <ol>
              <li>
                Question: an association in a fictional sample; no causal or population
                claim.
              </li>
              <li>
                Doctor: inspect the computed profile, missing entry, duplicate
                combinations, types and potential outlier counts below.
              </li>
              <li>
                Studio: inspect the linked scatter configuration, eligible/displayed
                counts and warnings.
              </li>
              <li>
                Bias concepts: <Link href="/bias-explorer#sampling">sampling</Link>,{" "}
                <Link href="/bias-explorer#confounding">confounding</Link> and{" "}
                <Link href="/bias-explorer#missing">missingness</Link> are educational
                links only. Returning here preserves your real project; reopening the
                demonstration starts its isolated review again.
              </li>
              <li>
                Statistics: Pearson association and supported interval computed with
                teaching design assertions; inspect the exact results below.
              </li>
              <li>
                Evidence: inspect actual rule findings and intentionally unresolved
                precision, duplicates, missingness and selection questions.
              </li>
              <li>
                Limitations: all values and collection assumptions are invented;
                independence and model assumptions are unverified.
              </li>
              <li>
                Readiness: review the eight dimensions. Add your own investigation notes,
                alternatives and conclusion; example learner narratives are not prefilled.
              </li>
              <li>
                Presentation: write your own responses to prompts tied to the unresolved
                findings.
              </li>
              <li>
                Report: generate a preview and export the explicitly labeled synthetic
                review/manifest.
              </li>
            </ol>
          </details>
          <Workspace
            key={"demo-" + demoEpoch}
            input={demo}
            change={(s) => setDemo({ ...demo, state: s })}
            demo
            onReset={() => {
              setDemo(readinessDemonstration());
              setDemoEpoch((n) => n + 1);
            }}
          />
        </>
      ) : (
        <>
          {rebind && (
            <div
              className="notice readiness-rebind"
              role="region"
              aria-label="Project context changed"
            >
              <p>
                The project’s dataset or exact question changed. Export first if needed.
                Rebinding explicitly associates retained project assertions with the new
                context and clears review decisions and presentation responses. Journal
                entries retain their original context; conclusions are not transferred.
              </p>
              <button
                className="button button-secondary"
                onClick={() => {
                  setState({
                    ...state,
                    binding: currentBinding(input),
                    reviews: [],
                    responses: [],
                  });
                  setRebind(false);
                }}
              >
                Confirm rebind and clear dependent responses
              </button>
              <button className="text-button" onClick={() => setRebind(false)}>
                Keep original context
              </button>
            </div>
          )}
          <Workspace
            key={"research-" + epoch}
            onReset={reset}
            input={input}
            change={setState}
            bind={bind}
            assertions={<SharedAssertions />}
          />
        </>
      )}
    </div>
  );
}
