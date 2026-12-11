# Application boundaries

All six modules are implemented client workspaces. The root DatasetProvider owns accepted/pending workers and session lifecycle; raw values never become server component props. The obsolete informational [module] route has been removed. Bias Explorer uses its own synthetic worker and never receives the accepted dataset or private notes.

The worker retains raw tuples, profile/numeric/frequency caches and one prepared chart table. React receives bounded pages and marks. Pure CSV/profiling/statistical/visualization functions remain separate from rendering. Chart preparation never reparses CSVs. Generated column IDs, Maps, versioned view models and correlation IDs preserve the trust and stale-response boundary.

Visualization UI uses Recharts for scatter/bar/line and custom SVG for histogram/box/heatmap with exact table alternatives. Local export helpers escape XML/CSV text and use safe filenames. Statistics Lab selects values from the accepted worker without reparsing, then uses a separately cancellable worker and versioned AnalysisResult. Evidence Checker consumes bounded actual projections of that contract. The Phase 1 foundation-check remains a separately enabled technical fixture.

See [architecture](../docs/ARCHITECTURE.md), [dataset contract](../docs/DATASET_DOCTOR.md) and [chart contract](../docs/VISUALIZATION_STUDIO.md).

Phase 6 adds pure evidence rules/registry/export adapters in `lib/evidence`, typed contracts in `types/evidence.ts`, and the session-only `features/evidence` UI/provider. Statistics/Studio publish bounded actual outputs; no raw-table duplication or claim NLP. Research Readiness is implemented in `lib/readiness`, `types/readiness.ts` and `features/readiness`: original criteria, currentness/availability/action projection, contextual learner state, summary-only reports/manifest and an isolated computed demonstration. Phase 8 remains gated.
