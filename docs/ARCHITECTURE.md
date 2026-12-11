# Architecture

## Phase 9A release configuration (2026-12-10)

Six-module algorithms/state are unchanged. Normal Next responses now share compatible security headers with a loopback static-export verifier. Opt-in export uses ignored work output; default remains normal Next. Eight current diagrams and required host routing/header caveats are in [release architecture](release/ARCHITECTURE_DIAGRAMS.md) and [hosting plan](release/HOSTING_PLAN.md).

## Phase 8 audit refinements (2026-12-10)

Pending Statistics work is canceled on configuration identity changes, chart publication checks the latest committed draft, and asynchronous export lifecycle keys invalidate obsolete conversions. Optional unavailable mean intervals no longer discard valid summaries. Evidence and Readiness share one generalization-applicability predicate; worker runtime envelopes reject malformed identity before dereference. No provider redesign, dependency or statistical convention change. See the [independent audit](audit/PHASE_8_AUDIT_REPORT.md).

## Current Phase 7 architecture (2026-12-10)

All six modules are implemented. The root DatasetProvider → EvidenceProvider → ReadinessProvider retain accepted data, bounded immutable output/evaluation projections and contextual student project/review/journal/presentation state in memory. Explicit bindings and exact structured dependency comparison expose stale/unavailable references. Pure readiness availability/action rules project existing methodological findings without recomputation. Summary-only reports/manifest omit row arrays and raw tables. The isolated original demo calls established engines using separate toy state. No dependency/backend/storage/remote was added. [Full contract](RESEARCH_READINESS.md). Earlier sections below describe historical phase decisions; they do not gate the implemented modules. Phase 8 audit/remediation is complete; Phase 9 requires separate authorization.

## Phase 6 implementation (2026-12-09)

EvidenceProvider inside the existing DatasetProvider retains eight bounded, versioned analysis/chart projections plus separate student claim/design/source/reflection state in browser memory. Module outputs are published from actual correlated results, without raw tables or reanalysis. Explicit bindings never follow a newer revision silently. Settings, dataset replacement, eviction and cleared state are reflected in currency; dataset replacement resets source/design assertions. Thirty pure rules consume typed snapshots, emit scoped findings and preserve traceability. Main-thread evaluation is bounded, cancellable and stale-aware; local JSON/CSV/text omit filenames and reuse existing escaping. No new dependency, worker, backend or persistence. See [rules and contracts](EVIDENCE_CHECKER.md). Research Readiness remains gated.

## Phase 5 implementation (2026-12-09)

Statistics Lab extends the accepted worker with a validated analysis-input query; it selects numeric/category views without parsing again. A separate cancellable statistics.worker computes a versioned result and retains full derived tables for bounded paging/local exports. Draft settings mark the previous result stale. New run/cancel/unmount/replacement invalidates requests and releases the analysis worker while preserving the accepted dataset. Pure distributions/statistics, source extraction, contracts, recommendations, presentation and exports are separate. No dependency, persistence or server data path was added. [Full architecture and contract](STATISTICS_LAB.md). Evidence Checker and Research Readiness remain future work.

## Phase 4 implementation (2026-12-09)

Bias Explorer adds eight pure versioned synthetic models in lib/simulations, a declarative content/control catalog, typed contracts, a separate bounded experiments.worker and a five-stage client interface. No new dependency, server data path or dataset-provider mutation. Each control change debounces 120 ms, terminates stale work, correlates replies and has a 10-second watchdog. Completed results remain explicitly labeled while controls are pending. Learner notes never enter workers/storage/URLs. Compact shared scatter geometry and 20-row tables bound the DOM. Deliberate teaching distortions are isolated from Studio. See [the model/architecture contract](BIAS_EXPLORER.md). Remaining readiness/inference architecture below is proposed, not implemented.

## Phase 3 implementation (2026-12-08)

Visualization Studio extends the accepted dataset worker with typed chart, category-search and chart-export queries. Pure transformations, Pearson/box/aggregation adapters, recommendation rules, image geometry and safe CSV/JSON exports live in `src/lib/visualization/`; presentation is separate in `src/features/visualization/`. Recharts renders smaller scatterplots, bars and lines; custom SVG renders intervals/boxes/matrices and dense composite scatter paths, all with numerical tables. No new dependency or dataset parsing infrastructure was created.

A single prepared-chart cache stores the applied spec and full eligible/derived table inside the worker. Replies contain bounded marks and 20 table rows; category searches return 10 options. Pagination and export reuse that cache. The root provider routes request IDs to the accepted job. UI generations discard obsolete results, and dataset identity resets visualization settings on replacement. The canvas is memoized so editing draft labels/settings does not rerender the applied chart.

SVG/PNG images are built locally from the same prepared values in a portable layout; CSV/JSON are worker-prepared local downloads. Source values never reach a server component. Full variable identities survive label customization in methodology. See [Visualization Studio](VISUALIZATION_STUDIO.md) for statistical, state, accessibility and future-module contracts. Later module architecture below remains planned.

## Phase 2 implementation (2026-12-08)

Dataset Doctor now implements the browser data boundary below. Actual source is `src/features/dataset/`, with DatasetProvider in the root layout, not the originally proposed route-group layout. One accepted worker plus one pending replacement preserves the previous dataset on errors/cancel. Request IDs, termination and watchdogs reject stale results. Parsing/profiling run once per import; raw tuples and frequency caches stay in the worker. Client UI requests bounded pages. See [the full contract](DATASET_DOCTOR.md).

The provider exposes profile/preview/column through useDataset(); future modules share this session. Chart-series requests are deliberately deferred until Phase 3. ADR-005's general Recharts choice remains for future chart work; this module uses a small accessible SVG histogram and CSS bars with equivalent tables. No package was added or updated. Shared state uses context and refs/callbacks rather than a reducer dependency.

The remaining simulation, readiness and visualization-workspace architecture describes future work. No backend, persistent storage, remote, or deployment exists.

Version 0.1, 2026-12-08. **Phase 2 Dataset Doctor implemented; remaining module workflows stay planned.** This is a single local Next.js application; no public deployment exists.

## Decisions

| ID      | Decision                                            | Rationale and consequence                                                                                                            |
| ------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| ADR-001 | Next.js App Router + strict TypeScript              | Matches requested stack, supports semantic public pages and interactive client islands; requires deliberate server/client boundaries |
| ADR-002 | Browser memory, no backend for research data        | Minimizes collection and deployment complexity; reload loses unsaved data and large datasets are out of scope                        |
| ADR-003 | Dedicated worker for parse/profile/transform        | Keeps the UI responsive and allows cancellation; introduces messaging/build/CSP verification                                         |
| ADR-004 | Pure calculation libraries with adapters            | Independent testing and future reuse; library conventions must be reconciled explicitly                                              |
| ADR-005 | Recharts behind small chart adapters, pending spike | React-friendly SVG interaction; box plots/heatmaps and accessibility need custom presentation and verification                       |
| ADR-006 | React context/reducer for workspace lifecycle       | One active dataset and explicit states do not justify a global-state dependency                                                      |
| ADR-007 | Deterministic readiness rules and local exports     | Traceable feedback without AI or false scientific-validity claims                                                                    |
| ADR-008 | npm, exact direct pins, committed lockfile          | One reproducible toolchain; registry evidence is rechecked before installation                                                       |
| ADR-009 | Versioned synthetic experiments                     | Reproducible teaching examples with known mechanisms; no real-world causal claims                                                    |
| ADR-010 | Static export is the preferred release candidate    | Hosting simplicity without research endpoints; must verify workers, routing, headers, and feature compatibility before adopting      |

## System boundary

```mermaid
flowchart LR
  A[Local CSV or bundled synthetic example] --> B[Browser input validation]
  B --> C[Dedicated browser worker]
  C --> D[Immutable table and pure calculations]
  D --> E[Profile and chart view models]
  E --> F[Client workspace UI]
  G[Versioned synthetic experiment] --> F
  F --> H[Readiness self-assessment]
  H --> I[Explicit local text or JSON download]
  F --> J[Clear or reload discards session]
```

Next.js renders the public shell and serves static application assets. It does not receive the dataset. No upload endpoint, server action, database, analytics collector, external font call, remote image, or AI service is planned.

## Planned source boundaries

- `src/app/`: routes, metadata, layout, static educational pages, and error boundaries. Public page content may use server components, but no user-data props or serialization.
- `src/app/(workspace)/layout.tsx`: wraps tool pages in a client workspace provider that survives navigation within that layout.
- `src/features/dataset-doctor/`: upload, profile explanations, preview table, and decision prompts.
- `src/features/visualization-studio/`: chart choices, compatible selectors, exclusions, summaries, and table alternatives.
- `src/features/bias-explorer/`: experiment controls and reflection UI.
- `src/features/research-readiness/`: self-assessment and report preview/download.
- `src/lib/csv/`: schema validation, inference policy, missing classification, duplicate identity.
- `src/lib/statistics/`: pure finite-number calculations and statistical library adapters.
- `src/lib/simulations/`: seeded models and experiment invariants.
- `src/lib/readiness/`: versioned prompts, rule evaluation, report schema.
- `src/lib/privacy/`: safe export/filenames, clear policy, limits.
- `src/workers/`: browser worker entry and typed message orchestration.
- `src/components/`: reusable semantic controls, navigation, tables, educational explanations, and chart frames.
- `src/types/`: shared domain/message contracts without framework imports.

Do not create empty feature pages or fake tools to fill navigation. Phase 1 can show truthful informational states for later phases; label the release incomplete and provide no nonfunctional upload controls.

## Domain contracts to implement

| Concept             | Proposed contract                                                                                            |
| ------------------- | ------------------------------------------------------------------------------------------------------------ |
| Dataset identity    | Internal opaque ID and revision; filename is local display text only                                         |
| Column              | Stable internal ID, original header, inferred/selected analytical type, reason, unit note                    |
| Raw table           | Read-only arrays of original strings indexed by column position; avoid objects keyed by user headers         |
| Profile             | Total/usable/missing/invalid counts, unique/constant/duplicate metrics, summaries and warnings               |
| Numeric result      | Discriminated success with value and n, or unavailable with reason; never NaN/Infinity UI values             |
| Chart specification | Kind, selected column IDs, analytical view policy, scales, bins/aggregation, labels, exclusions              |
| Simulation          | Experiment ID, model version, parameters, fixed seed, generated data and derived summaries                   |
| Readiness response  | Criterion ID, status, evidence note; no name, school, email, or required identifiers                         |
| Export report       | Schema version, rule version, generation time, responses, computed observations, recommendations, disclaimer |

These are design contracts, not exported TypeScript types yet.

## Worker lifecycle and data ownership

Validate file size/extension before parsing. Pass the File to one dedicated worker; retain the authoritative raw table there. Use Papa Parse local-file chunk callbacks inside the worker (no nested worker), dynamic typing off, explicit comma delimiter, and abort on limits or structural errors.

Main-thread state holds profile summaries, a bounded current preview page, selected chart series, and readiness responses. Avoid copying the entire dataset into React state. Requests and responses carry request ID and dataset revision. Stale replies are discarded.

Lifecycle: empty -> validating -> parsing -> profiling -> ready; validation/parsing errors expose recovery; cancel ends the pending job. Maintain the last accepted dataset during replacement. Create a pending worker for a replacement and swap only on success; limit concurrent work to the accepted dataset plus one pending parse. Terminate workers and release arrays/object URLs on clear or unmount.

A dedicated-worker spike must verify bundling and CSP under the selected Next version before Phase 2. No assumption that Papa's convenient worker flag fits every build target.

## Analysis and charts

Raw strings remain immutable. Student-selected analytical typing and missing-token policies produce derived views only; every view records its policy and exclusions. Summaries use all eligible records. Large visual displays may use a reproducible, labeled sample while statistics and denominators remain full-data.

Chart adapters accept prepared view models and never infer statistical meaning on their own. Histogram bins, box summaries, line aggregation, and heatmap pairwise correlations are computed in the library layer. Recharts supplies common interactive primitives; custom SVG may be required for boxes and heatmap cells, with text/table alternatives. A small Phase 1 spike will determine whether this stays maintainable.

## Storage and network

No localStorage, IndexedDB, cookies, service worker, session replay, or remote logging for research data. A future explicit theme preference may use a harmless local preference only after documentation; the initial design needs no persistence.

Application asset fetches and same-origin bundled example fetches are permitted. User file content and responses must never enter URLs, fetch/XHR/beacon/WebSocket traffic, logs, crash reports, server components, or form submissions. Test the boundary across navigation, error, clear, and export paths.

## Future expansion

Statistics Lab can reuse numeric adapters and explicit assumption prompts. Evidence Checker can reuse versioned readiness rules with traceable explanations. A future Python/FastAPI service would change the privacy boundary and requires a fresh product/consent/security decision; it is not a hidden fallback for big files.

Avoid a monorepo, microservices, plugin framework, repository pattern, or speculative database schema now. Add boundaries when behavior needs them.

## Risks and checks

Largest technical uncertainties: current package peer compatibility, worker compilation, chart accessibility, chart rendering at limits, and stable inference for mixed/identifier data. Mitigate with the dependency gate, a small worker/chart spike, conservative defaults, independent fixtures, and measured limits. No runtime implementation has validated this design.

## Phase 1 implementation (2026-12-08)

The foundation is now implemented; the full student data flow above remains a design. Public pages are prerendered. src/app/[module]/page.tsx statically generates six content-driven informational routes from src/content/modules.ts, including Statistics Lab and Evidence Checker as explicitly requested in Phase 1. No workspace provider or student data lifecycle exists yet.

The site shell, navigation, typography, notices, progress state, original icons/illustration, and error/404 boundaries are implemented. Scientific dependencies are imported only by the isolated foundation-check feature and its worker. Its route returns 404 unless INSIGHTLAB_ENABLE_CHECKS=1 is set when building/running development.

A real worker parses a synthetic CSV string and computes reference summaries. Recharts renders the returned points with an equivalent table. Production integration, cancellation, restart, and typed results were verified in three engines. This does not validate file uploads, full profiling, all chart types, or maximum-size workloads.

Development and production use webpack for one verified worker build path. Static export and Turbopack remain unevaluated. Next's client navigation may retain inactive route DOM; future session cleanup must be explicit rather than assuming every navigation unmounts a page.

Next.js agent-rule generation, upgrade guidance, and agent feedback are explicitly disabled in next.config.ts. The first development launch appended framework guidance to AGENTS.md; those generated blocks were removed while preserving the project instructions.
