"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { WorkspaceGuide } from "@/components/education/workspace-guide";
import { PageIntro, Notice } from "@/components/ui/primitives";
import { DatasetUpload } from "@/features/dataset/upload";
import { useDataset } from "@/features/dataset/session-provider";
import type { AnalysisConfig, StatisticalMethod } from "@/types/analysis";
import type { DatasetProfile } from "@/types/dataset";
import type { CategoryPage } from "@/types/visualization";
import {
  defaultAnalysis,
  methodDefinition,
  recommendMethods,
  statisticalMethods,
} from "@/content/statistical-methods";
import { useAnalysis } from "./use-analysis";
import { useEvidenceSession } from "@/features/evidence/session-provider";
import { StatisticalResults } from "./results";
function GroupSelection({
  column,
  selected,
  change,
}: {
  column: string;
  selected: string[];
  change: (v: string[]) => void;
}) {
  const { categories } = useDataset(),
    [search, setSearch] = useState(""),
    [offset, setOffset] = useState(0),
    [reply, setReply] = useState<{ key: string; page: CategoryPage } | null>(null),
    [error, setError] = useState(""),
    key = JSON.stringify([column, search, offset]);
  useEffect(() => {
    let active = true;
    categories(column, search, offset)
      .then((page) => {
        if (active) setReply({ key, page });
      })
      .catch(() => {
        if (active) setError("Group labels could not be read. Reselect the variable.");
      });
    return () => {
      active = false;
    };
  }, [categories, column, key, offset, search]);
  const page = reply?.key === key ? reply.page : null;
  return (
    <fieldset className="stats-group-selection">
      <legend>Choose groups explicitly</legend>
      <p className="small-copy">
        Welch requires exactly two; selection order defines A minus B. ANOVA supports 2–8.
        Descriptive summaries may use all groups when there are at most eight.
      </p>
      <label htmlFor="stats-find-groups">Find a group label</label>
      <input
        id="stats-find-groups"
        type="search"
        value={search}
        maxLength={120}
        onChange={(e) => {
          setSearch(e.target.value);
          setOffset(0);
        }}
      />
      <div className="stats-group-options">
        {page?.options.map((o) => (
          <label key={o.value}>
            <input
              type="checkbox"
              checked={selected.includes(o.value)}
              disabled={selected.length >= 8 && !selected.includes(o.value)}
              onChange={() =>
                change(
                  selected.includes(o.value)
                    ? selected.filter((v) => v !== o.value)
                    : [...selected, o.value],
                )
              }
            />
            <code>{JSON.stringify(o.value)}</code>
            <span>n = {o.count}</span>
          </label>
        ))}
      </div>
      {!page && <p role="status">{error || "Reading local group labels…"}</p>}
      {page && (
        <div className="bias-pagination">
          <button
            type="button"
            disabled={offset === 0}
            onClick={() => setOffset((v) => Math.max(0, v - 10))}
          >
            Previous groups
          </button>
          <span>
            {page.total ? offset + 1 : 0}–{Math.min(offset + 10, page.total)} of{" "}
            {page.total}
          </span>
          <button
            type="button"
            disabled={offset + 10 >= page.total}
            onClick={() => setOffset((v) => v + 10)}
          >
            Next groups
          </button>
        </div>
      )}
      <p className="small-copy">
        Selected order:{" "}
        {selected.length
          ? selected.map((s, i) => `${i + 1}: ${JSON.stringify(s)}`).join("; ")
          : "all eligible groups (except Welch, which requires two explicit choices)"}
      </p>
    </fieldset>
  );
}
function Workspace({ profile }: { profile: DatasetProfile }) {
  const { invalidate } = useEvidenceSession();
  const [config, setConfig] = useState(() => defaultAnalysis(profile)),
    [seedText, setSeedText] = useState("20261209"),
    [exportMessage, setExportMessage] = useState(""),
    [exportBusy, setExportBusy] = useState(false),
    epoch = useRef({ value: 0 }),
    urls = useRef(new Set<string>()),
    analysis = useAnalysis(config),
    selected = methodDefinition(config.method),
    recommendation = recommendMethods(config, profile);
  const numeric = profile.columns.filter((c) => c.type === "numeric" && !c.identifier),
    categorical = profile.columns.filter(
      (c) => ["categorical", "boolean"].includes(c.type) && !c.identifier,
    ),
    chi = config.method === "chi-square",
    paired = config.method === "paired",
    xy = ["pearson", "spearman", "regression", "paired", "chi-square"].includes(
      config.method,
    ),
    grouped =
      ["welch", "anova"].includes(config.method) || config.method === "descriptive",
    seedValid =
      /^\d+$/.test(seedText) && Number(seedText) >= 1 && Number(seedText) <= 2147483646;
  const change = (c: AnalysisConfig) => {
    invalidate(
      "analysis",
      "Statistics Lab settings changed; run and explicitly select new evidence.",
    );
    epoch.current.value++;
    setExportMessage("");
    setExportBusy(false);
    const changedModel =
      c.method !== config.method ||
      ["x", "y", "group", "pairId"].some(
        (k) =>
          c[k as "x" | "y" | "group" | "pairId"] !==
          config[k as "x" | "y" | "group" | "pairId"],
      ) ||
      JSON.stringify(c.groups) !== JSON.stringify(config.groups);
    setConfig(
      changedModel
        ? {
            ...c,
            design: {
              ...c.design,
              measurement: false,
              distribution: false,
              linear: false,
              equalVariance: false,
              aligned: false,
              paired: false,
            },
          }
        : c,
    );
  };
  const design = <K extends keyof AnalysisConfig["design"]>(
    key: K,
    value: AnalysisConfig["design"][K],
  ) => change({ ...config, design: { ...config.design, [key]: value } });
  const method = (id: StatisticalMethod) => {
    const oldChi = config.method === "chi-square",
      nextChi = id === "chi-square",
      columns = nextChi ? categorical : numeric;
    change({
      ...config,
      method: id,
      x: oldChi !== nextChi ? (columns[0]?.id ?? "") : config.x,
      y: oldChi !== nextChi ? (columns[1]?.id ?? "") : config.y,
      group:
        ["welch", "anova"].includes(id) && !config.group
          ? (categorical[0]?.id ?? "")
          : config.group,
    });
  };
  useEffect(() => {
    const active = urls.current,
      exportState = epoch.current;
    return () => {
      exportState.value++;
      for (const url of active) URL.revokeObjectURL(url);
      active.clear();
    };
  }, []);
  const download = async (format: "json" | "csv") => {
    const token = epoch.current.value;
    setExportBusy(true);
    setExportMessage("");
    try {
      const file = await analysis.download(format);
      if (epoch.current.value !== token) return;
      const url = URL.createObjectURL(new Blob([file.text], { type: file.mime }));
      urls.current.add(url);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = file.filename;
      anchor.click();
      setTimeout(() => {
        URL.revokeObjectURL(url);
        urls.current.delete(url);
      }, 1000);
      setExportMessage(
        "Prepared a local download. Review derived records and labels before sharing.",
      );
    } catch {
      if (epoch.current.value === token)
        setExportMessage(
          "This analysis changed or could not be exported. Run the current settings again.",
        );
    } finally {
      if (epoch.current.value === token) setExportBusy(false);
    }
  };
  return (
    <>
      <section className="stats-stage" aria-labelledby="stats-question" role="region">
        <p className="eyebrow">01 / START WITH THE QUESTION</p>
        <h2 id="stats-question">Choose a method with a reason</h2>
        <div className="stats-fields">
          <div>
            <label htmlFor="stats-objective">Research objective</label>
            <select
              id="stats-objective"
              value={config.objective}
              onChange={(e) =>
                change({
                  ...config,
                  objective: e.target.value as AnalysisConfig["objective"],
                })
              }
            >
              <option value="describe">Describe measurements</option>
              <option value="associate">Explore an association</option>
              <option value="predict">Model Y using X</option>
              <option value="compare">Compare groups or paired measurements</option>
              <option value="categorical">Compare categorical variables</option>
            </select>
          </div>
          <div>
            <label htmlFor="stats-method">Statistical method</label>
            <select
              id="stats-method"
              value={config.method}
              onChange={(e) => method(e.target.value as StatisticalMethod)}
            >
              {statisticalMethods.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <details className="method-details">
          <summary>Suggested methods for this objective</summary>
          <div className="stats-recommendations">
            {recommendation.methods.map((m) => (
              <article key={m.id}>
                <h3>{m.name}</h3>
                <p>{m.question}</p>
                <p className="small-copy">{m.why}</p>
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => method(m.id)}
                >
                  Use {m.name}
                </button>
              </article>
            ))}
          </div>
        </details>
        <ul className="stats-cautions">
          {recommendation.cautions.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <details className="stats-library">
          <summary>Method library: assumptions, alternatives and limits</summary>
          {statisticalMethods.map((m) => (
            <article key={m.id}>
              <h3>{m.name}</h3>
              <p>{m.question}</p>
              <p>
                <strong>Assumptions:</strong> {m.assumptions}
              </p>
              <p>
                <strong>Limits:</strong> {m.limits}
              </p>
              <p>
                <strong>Alternatives:</strong> {m.alternatives}
              </p>
              <button type="button" onClick={() => method(m.id)}>
                Select {m.name}
              </button>
            </article>
          ))}
        </details>
      </section>
      <section className="stats-stage" aria-labelledby="stats-configure" role="region">
        <p className="eyebrow">02 / MAKE THE DESIGN EXPLICIT</p>
        <h2 id="stats-configure">Configure {selected.name}</h2>
        <p>{selected.question}</p>
        <div className="stats-fields">
          <div>
            <label htmlFor="stats-x">{chi ? "Row category" : "X measurement"}</label>
            <select
              id="stats-x"
              value={config.x}
              onChange={(e) => change({ ...config, x: e.target.value })}
            >
              <option value="">Choose a variable</option>
              {(chi ? categorical : numeric).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          {xy && (
            <div>
              <label htmlFor="stats-y">{chi ? "Column category" : "Y measurement"}</label>
              <select
                id="stats-y"
                value={config.y}
                onChange={(e) => change({ ...config, y: e.target.value })}
              >
                <option value="">Choose a different variable</option>
                {(chi ? categorical : numeric)
                  .filter((c) => c.id !== config.x)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>
          )}
          {grouped && (
            <div>
              <label htmlFor="stats-group">
                Group variable{config.method === "descriptive" ? " (optional)" : ""}
              </label>
              <select
                id="stats-group"
                value={config.group}
                onChange={(e) => change({ ...config, group: e.target.value, groups: [] })}
              >
                <option value="">
                  {config.method === "descriptive"
                    ? "No groups — all observations"
                    : "Choose a group variable"}
                </option>
                {categorical.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          {paired && (
            <div>
              <label htmlFor="stats-pair-id">Unique unit ID for pairing</label>
              <select
                id="stats-pair-id"
                value={config.pairId}
                onChange={(e) => change({ ...config, pairId: e.target.value })}
              >
                <option value="">Choose an ID column</option>
                {profile.columns
                  .filter((c) => c.id !== config.x && c.id !== config.y)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
              <p className="small-copy">
                Wide format only: one source row per nonmissing unique ID, with X/Y on
                that row. Duplicate IDs anywhere reject pairing; long format is not
                matched silently.
              </p>
            </div>
          )}
          {!["spearman", "chi-square"].includes(config.method) && (
            <div>
              <label htmlFor="stats-confidence">Confidence level</label>
              <select
                id="stats-confidence"
                value={config.confidence}
                onChange={(e) =>
                  change({
                    ...config,
                    confidence: Number(e.target.value) as AnalysisConfig["confidence"],
                  })
                }
              >
                <option value="0.9">90%</option>
                <option value="0.95">95%</option>
                <option value="0.99">99%</option>
              </select>
              <p className="small-copy">
                Intervals are supplied only for explicitly supported estimands.
              </p>
            </div>
          )}
          {config.method === "spearman" && (
            <div>
              <label htmlFor="stats-seed">Permutation seed</label>
              <input
                id="stats-seed"
                type="text"
                inputMode="numeric"
                value={seedText}
                maxLength={10}
                aria-invalid={!seedValid}
                onChange={(e) => {
                  setSeedText(e.target.value);
                  if (
                    /^\d+$/.test(e.target.value) &&
                    Number(e.target.value) >= 1 &&
                    Number(e.target.value) <= 2147483646
                  )
                    change({ ...config, seed: Number(e.target.value) });
                }}
              />
              <p className="small-copy">
                1–2147483646. Exact permutation enumeration through n=8; 4,999 seeded
                draws for n=9–500; large-sample approximation above 500.
              </p>
            </div>
          )}
        </div>
        {grouped && config.group && (
          <GroupSelection
            key={config.group}
            column={config.group}
            selected={config.groups}
            change={(groups) => change({ ...config, groups })}
          />
        )}
        <fieldset className="stats-design">
          <legend>Confirm what the CSV cannot tell us</legend>
          <div className="stats-fields">
            <div>
              <label htmlFor="stats-study">Study design</label>
              <select
                id="stats-study"
                value={config.design.study}
                onChange={(e) =>
                  design("study", e.target.value as AnalysisConfig["design"]["study"])
                }
              >
                <option value="unknown">Not yet specified</option>
                <option value="observational">Observational study</option>
                <option value="randomized">Randomized experiment</option>
                <option value="nonrandomized">Nonrandomized experiment</option>
              </select>
            </div>
            <div>
              <label htmlFor="stats-units">Independence between units</label>
              <select
                id="stats-units"
                value={config.design.units}
                onChange={(e) =>
                  design("units", e.target.value as AnalysisConfig["design"]["units"])
                }
              >
                <option value="unknown">I need to investigate</option>
                <option value="independent">
                  Distinct units are independent by design
                </option>
                <option value="clustered">Clustered or repeated units</option>
              </select>
            </div>
            <div>
              <label htmlFor="stats-sampling">Sampling approach</label>
              <select
                id="stats-sampling"
                value={config.design.sampling}
                onChange={(e) =>
                  design(
                    "sampling",
                    e.target.value as AnalysisConfig["design"]["sampling"],
                  )
                }
              >
                <option value="unknown">Not yet known</option>
                <option value="probability">Probability sampling</option>
                <option value="convenience">Convenience or purposive sampling</option>
              </select>
            </div>
            {["welch", "paired", "anova"].includes(config.method) && (
              <div>
                <label htmlFor="stats-comparison">Comparison structure</label>
                <select
                  id="stats-comparison"
                  value={config.design.comparison}
                  onChange={(e) =>
                    design(
                      "comparison",
                      e.target.value as AnalysisConfig["design"]["comparison"],
                    )
                  }
                >
                  <option value="unknown">I need to confirm</option>
                  <option value="independent">Independent groups</option>
                  <option value="paired">Matched measurements within units</option>
                </select>
              </div>
            )}
          </div>
          <div className="stats-confirmations">
            <label>
              <input
                type="checkbox"
                checked={config.design.measurement}
                onChange={(e) => design("measurement", e.target.checked)}
              />
              <span>
                The selected measurement scales are meaningful for this method; numeric
                codes alone do not establish a suitable scale.
              </span>
            </label>
            {["pearson", "spearman", "regression"].includes(config.method) && (
              <label>
                <input
                  type="checkbox"
                  checked={config.design.aligned}
                  onChange={(e) => design("aligned", e.target.checked)}
                />
                <span>
                  X and Y in each row describe the same unit; different units are
                  independent as specified above.
                </span>
              </label>
            )}
            {paired && (
              <label>
                <input
                  type="checkbox"
                  checked={config.design.paired}
                  onChange={(e) => design("paired", e.target.checked)}
                />
                <span>
                  I confirm X and Y belong to the same unit identified by the unique ID on
                  each row.
                </span>
              </label>
            )}
            {!["spearman", "chi-square"].includes(config.method) && (
              <label>
                <input
                  type="checkbox"
                  checked={config.design.distribution}
                  onChange={(e) => design("distribution", e.target.checked)}
                />
                <span>
                  I have reviewed and can justify the distribution/error assumptions for
                  model-based inference. A normality-test result alone is not proof.
                </span>
              </label>
            )}
            {config.method === "regression" && (
              <label>
                <input
                  type="checkbox"
                  checked={config.design.linear}
                  onChange={(e) => design("linear", e.target.checked)}
                />
                <span>
                  I can justify a linear mean relationship with approximately constant
                  error variance after inspecting residuals.
                </span>
              </label>
            )}
            {config.method === "anova" && (
              <label>
                <input
                  type="checkbox"
                  checked={config.design.equalVariance}
                  onChange={(e) => design("equalVariance", e.target.checked)}
                />
                <span>
                  I can justify the common population-variance assumption for classical
                  ANOVA; similar sample spreads alone do not prove it.
                </span>
              </label>
            )}
          </div>
          <p className="small-copy">
            These confirmations record your assumptions. They are not approval by
            InsightLab. You can first run descriptive estimates and inspect plots while
            inference is withheld.
          </p>
        </fieldset>
        <div className="stats-run-actions">
          <button
            className="button button-primary"
            disabled={config.method === "spearman" && !seedValid}
            onClick={() => analysis.run()}
          >
            Run analysis
          </button>
          <button
            className="button button-secondary"
            disabled={!analysis.busy}
            onClick={analysis.cancel}
          >
            Cancel analysis
          </button>
          <button
            className="button button-secondary"
            onClick={() => {
              analysis.cancel();
              change(defaultAnalysis(profile));
              setSeedText("20261209");
            }}
          >
            Reset analysis settings
          </button>
        </div>
        <p role="status" className="stats-status" data-testid="analysis-status">
          {analysis.message}
        </p>
      </section>
      <section
        className="stats-stage stats-observe"
        aria-labelledby="stats-results"
        role="region"
      >
        <p className="eyebrow">03 / OBSERVE, THEN INTERPRET</p>
        <h2 id="stats-results">Results with their limits</h2>
        {analysis.result ? (
          <StatisticalResults
            result={analysis.result}
            current={analysis.current}
            page={analysis.page}
          />
        ) : (
          <div className="stats-empty">
            <h3>Your analysis starts with a question.</h3>
            <p>
              Choose variables and run the selected method. Computed results, exclusions,
              plots and assumption guidance will appear here.
            </p>
          </div>
        )}
        <div className="stats-export">
          <h3>Take a transparent record with you</h3>
          <p>
            <Link href="/evidence-checker">
              Review this applied result in Evidence Checker
            </Link>
            . A bounded result snapshot stays in this session; explicitly bind it to a
            structured claim.
          </p>
          <p>
            Downloads contain results, settings, exclusions, assumptions, warnings and
            selected derived records/labels. They do not include the dataset filename or
            automatically generated research claims. Review before sharing.
          </p>
          <div className="stats-run-actions">
            <button
              className="button button-secondary"
              disabled={
                !analysis.current ||
                exportBusy ||
                (config.method === "spearman" && !seedValid)
              }
              onClick={() => download("json")}
            >
              Download analysis JSON
            </button>
            <button
              className="button button-secondary"
              disabled={
                !analysis.current ||
                exportBusy ||
                (config.method === "spearman" && !seedValid)
              }
              onClick={() => download("csv")}
            >
              Download analysis CSV
            </button>
          </div>
          <p role="status" className="small-copy">
            {exportMessage}
          </p>
        </div>
      </section>
    </>
  );
}
export function StatisticsLab() {
  const { dataset } = useDataset();
  return (
    <div className="shell stats-shell">
      <div className="breadcrumbs">
        <Link href="/#lab">The lab</Link>
        <span aria-hidden="true">/</span>
        <span>Statistics Lab</span>
      </div>
      <PageIntro eyebrow="CHOOSE METHODS WITH A REASON" title="Statistics Lab" />
      <WorkspaceGuide
        module="statistics"
        resultsId={dataset ? "stats-results" : undefined}
      />
      <Notice title="Local analysis, visible assumptions">
        <p>
          Results stay in this browser. Recommendations do not approve a method or
          establish that its assumptions hold.
        </p>
      </Notice>
      <details className="stats-ingestion" open={!dataset}>
        <summary>
          {dataset
            ? "Choose or replace the dataset"
            : "Start with a local CSV or a synthetic example"}
        </summary>
        <DatasetUpload idPrefix="statistics" />
      </details>
      {dataset ? (
        <Workspace key={dataset.id} profile={dataset} />
      ) : (
        <section className="doctor-empty">
          <h2>Bring a question and a dataset.</h2>
          <p>
            Load an example above, or inspect a public CSV in{" "}
            <Link href="/dataset-doctor">Dataset Doctor</Link>. Statistics Lab will share
            the accepted dataset without reparsing it.
          </p>
          <p className="small-copy">
            Eight methods, supported confidence intervals and explicit study-design
            checks. Evidence Checker connects results to explicit claims; Research
            Readiness connects your project and remaining work.
          </p>
        </section>
      )}
    </div>
  );
}
