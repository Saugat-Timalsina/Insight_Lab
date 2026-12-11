# InsightLab Phase 3 completion report

2026-12-08. Workspace `<REPOSITORY_ROOT>`, approved baseline **236c0e6**. Dataset Doctor and Visualization Studio are operational; the full six-module vision remains. No new dependency, backend, remote, publication, deployment or Phase 4 implementation.

## Implemented charts and student features

All six views render computed values and pass transformation/browser checks: scatterplot, configurable histogram, categorical count/mean/sum bars, grouped box plot, chronological line chart and pairwise Pearson heatmap. Students can select variables/groups, configure bins, search/filter exact categories, choose explicit aggregation/calendar periods, customize titles/axis labels, reset settings and inspect exact values through a captioned paginated table.

Recommendations are deterministic starting points ranked by analytical goal and available variable types. Each explains fit, a question, limits and alternatives. Interpretation distinguishes observed conditions from potential concerns: missing/excluded data, bin sensitivity, overlap, outliers, unequal groups, aggregation, absent periods, confounding and causation. No arbitrary quality score, method-selection test or validity claim is produced.

Local exports provide self-contained SVG, browser-rasterized PNG, the full eligible/derived visualization CSV and methodology JSON. Applied settings, full variable identities, source status, denominators and limits survive shortened/custom chart labels. Synthetic images explicitly say fictional; synthetic CSV names have a fixed marker. Source values remain unchanged.

## How the shared architecture works

The root DatasetProvider reuses the accepted File/table worker across Dataset Doctor and Studio navigation without parsing again. A pending replacement stays separate until accepted; failure/cancel leaves the previous dataset/chart intact. Successful replacement resets chart settings by dataset identity. Request IDs, accepted-job checks and UI generations reject stale responses; tests deliberately return an older chart after a newer one.

Pure transformations prepare bounded plot models and a full eligible/derived table in the worker. One applied-spec cache serves pagination/export without recomputation. React receives bounded marks, twenty table rows or ten category options. Draft settings do not trigger calculation until Build chart, and an unchanged memoized canvas avoids rerendering while students edit labels.

Important files: `src/types/visualization.ts`; `src/lib/visualization/transform.ts`, `statistics.ts`, `recommendations.ts`, `export.ts`, `svg.ts`; `src/features/visualization/`; and the extended `src/workers/dataset.worker.ts` / session-provider. [The module contract](VISUALIZATION_STUDIO.md) explains all messages and definitions.

Recharts reuses the established stack for small scatterplots, bars and lines. Custom SVG supplies exact histogram intervals, boxes, matrices and dense scatter paths. Tables and distinct shapes/dashes/signed labels supplement color. No extra package was needed. The trade-off is explicit custom geometry and convention testing, with full-table inspection replacing individual hover targets in dense scatter views.

## Statistical validation

**114 unit tests pass**, including existing profiling references. Independent checks verify Pearson +1/-1/0, constant/insufficient pairs, pairwise missingness, large offsets/scales, exact category identities and aggregates, histogram boundaries/count conservation, UTC sorting/repeated-period aggregation/gaps, and full-data results behind display sampling.

[1,2,3,4,100] has Type 7 Q1=2/Q3=4, whiskers 1/4 and one flagged value. A discovered interpolation edge is also explicit: [18,20,24,180] has Q3=63 but highest observed non-outlier 24. The display endpoint clamps to Q3=63 to avoid reversing into the box; both values remain in table/export and the flag still uses IQR fences. The lower-tail mirror is tested. This display convention was checked against the tagged [Matplotlib boxplot_stats source](https://github.com/matplotlib/matplotlib/blob/v3.10.8/lib/matplotlib/cbook.py), accessed 2026-12-08; no library/code was imported. The earlier observed-only display plan is refined transparently.

Numeric selectors exclude mixed/protected/identifier columns. Missing, invalid and explicit category exclusions are separate. Undefined correlations and unsupported precision return reasons. Box small-n/zero-IQR screening uses a disclosed observed-range policy. Single-period lines draw a point with calendar-aware axes; repeated periods require an explicit mean/sum. No values are imputed or removed.

## Test, build, integration and visual evidence

Normal production: **90 browser cases passed**, three intentional legacy-fixture skips, across Chromium/Firefox/WebKit, zero retries. Separately enabled Phase 1 foundation mode: **21 passed**, three opposite-mode skips; the normal build is restored. Type checking, lint, formatting, examples synchronization and production build pass.

Dataset Doctor's parsing/limits, malformed inputs, cancellation/restart/races, raw inspection, shared navigation, clear and reload remain covered. Direct worker integration checks charts/categories/exports and unchanged source previews. All six chart types have actual mark, configuration, independent image/data export and numerical-table checks. PNG signature/size and malicious text rasterization pass.

Automated accessibility/reflow scans pass for all six charts at 1440/320 CSS pixels in each engine; Dataset Doctor keeps its four-width checks and keyboard coverage. Numerical Inspect is keyboard accessible. Desktop/mobile canvases, outlier/unequal groups, a dense grouped display and an actual heatmap PNG were visually inspected. Screenshots accompany the delivery report. See [testing](TESTING.md).

## Measured performance

At **5 MiB / 20,000 rows / 100 columns**, worker median times range **8.0–380.1 ms**, including the twelve-variable matrix. Full UI Build-to-two-frames measurements range **85.4–846.5 ms** on Apple M5/24 GiB/Chromium. Largest recorded main-thread heartbeat gap after optimization: **22.8 ms**.

The initial 1,000-point scatter generated 3,094 SVG elements with a 91.2-ms gap. Composite paths retain those points with about twenty elements in the measured ungrouped case. Full eligible r/domains/tables are unaffected. Input and display caps remain conservative. [Performance](PERFORMANCE.md) contains progressive sizes, raw samples, methodology and device-specific limits; these timings are not mobile guarantees.

## Privacy and safe exports

Three-engine canaries found no uploaded filename/header/cell/title content in request URLs/headers/bodies, console or WebSockets, and no persistent browser dataset storage. UI/source text remains inert. SVG escapes XML and embeds no executable/external content; PNG conversion is local. CSV quotes values and prefixes formula/control-like textual cells, preserving actual numeric signs. Constant filenames prevent user-derived paths.

Downloads can still contain selected values/labels and should be reviewed before sharing. Temporary URLs are revoked; stale asynchronous exports are suppressed on cleanup. Clear releases application references, not forensic memory erasure. Page/assets still reach the local server. No public host, compliance certification or formal security audit is implied.

## Limits and next-phase readiness

Session data are lost on refresh; methodology/configuration export has no import/restore feature. Inference is conservative, arithmetic uses finite doubles, and recommendations need the research question/codebook. A deterministic 1,000-point display can miss patterns; high-cardinality categories need explicit subsets; >1,000 time points need explicit coarser aggregation. Dense views use table inspection instead of individual hover targets. Portable images have a separate layout and shortened labels, with full identities in metadata/CSV.

Real Safari/VoiceOver, low-memory/classroom hardware, heap profiling and hosted CSP/security review remain unverified. Rapid downloads may trigger native browser protections. Light mode and the existing ESLint support warning remain. No inferential statistics, causal proof, bias simulation or readiness report workflow was added.

The typed accepted profile/chart/count/notes API is ready for future Statistics Lab and Evidence Checker contracts. Bias Explorer is next on the development roadmap; its simulation models and interactions have not begun. **Phase 4 requires further authorization.** The other four modules remain honest informational routes.

## Study topics and Git

Trace a chart request from the provider to pure transformation, bounded reply, rendering and export. Study pairwise deletion versus complete-case n; Type 7 interpolation versus hinges; fences versus observed/display whiskers; aggregates versus observations; chronological gaps; display sampling versus statistical sampling; SVG DOM cost; worker structured cloning and request generations; and separate HTML/XML/CSV trust boundaries. Start with the independent reference tests, then inspect actual exported data alongside a chart.

The meaningful local Phase 3 commit and clean main status are recorded in repository history and the delivery copy. No push, remote configuration or public deployment occurred.
