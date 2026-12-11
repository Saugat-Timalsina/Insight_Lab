# Visualization Studio: methods and integration

Phase 3, method/schema version **1.0**. Six implemented exploratory views reuse the accepted Dataset Doctor worker. No CSV reparse, backend, automatic repair, persistence, inference testing, bias certification or later-phase module is added.

## Student workflow

Choose a local CSV or an original synthetic example here or in Dataset Doctor. The session persists across navigation. Choose an analytical goal to see compatible starting points, select a chart and variables, inspect the exclusions, then use **Build chart** to apply settings. Draft changes leave the applied chart visible with a notice and disable exports until applied. Reset settings restores visible defaults. Clear/reset or reload discards the dataset and views.

Chart titles and axis labels, including student-supplied units, are optional and limited to 120 UTF-16 code units each. They are treated as text. Numeric selectors contain only inferred numeric measurements without identifier flags. Mixed, all-missing, protected identifiers and date-like columns are not silently coerced. Group/category selectors accept categorical or boolean raw labels. The source codebook still determines whether a numerical summary is meaningful (for example, an ordinal rating).

## Implemented charts and conventions

| Chart               | Eligible inputs and calculation                                                                          | Display/workload bound                                                                                 |
| ------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Scatterplot         | Complete numeric pairs; optional raw category grouping; full-data Pearson r and domains                  | 1,000 deterministic display points; up to 7 groups with distinct shapes                                |
| Histogram           | One numeric variable; 1–50 requested equal-width bins; lower-inclusive intervals, final maximum included | Actual bins reduce for constants/representable edges; exact counts and proportions                     |
| Bar chart           | Raw category counts, or explicit numeric mean/sum within category                                        | At most 20 explicitly selected/all available categories; value axis includes zero, including negatives |
| Box plot            | One numeric variable, optional categories; Type 7 Q1/median/Q3; observed whiskers                        | At most 12 groups; up to 100 deterministic outlier dots per group; exact full-data counts              |
| Line chart          | Validated ISO dates and one numeric variable; optional groups; UTC day/month/year periods                | Up to 8 groups and 1,000 resulting time points; unique line dash patterns                              |
| Correlation heatmap | 2–12 selected numeric measurements; pairwise-complete Pearson r                                          | At most 144 cells; signed r, pairwise n and unavailable reasons                                        |

All source strings remain unchanged. Missing means blank/whitespace-only; NA remains literal text. Rows with any required missing value are classified missing first, then nonmissing incompatible rows as invalid, then complete rows outside an explicit category subset as filtered. Eligible + missing + invalid + filtered equals source rows for a successfully computed view. Counts are row counts, not counts of missing cells.

Displayed marks are chart units (points, bins, bars, boxes or cells), not a shared sample-size denominator. “Rows entering aggregates” counts eligible source observations contributing to bins/group/period summaries, not extra independent observations. Heatmap's global eligible count is complete across all selected columns; each coefficient has its own pairwise n and missing/invalid counts.

## Statistical safeguards

Means, sums, sample summaries and Type 7 quartiles reuse the stable numeric adapter. Unsupported finite precision, subnormal-derived summaries, overflow, undefined correlation and insufficient paired n return explicit reasons. Sum is a stable mean multiplied by contributing n, checked for finite output. This is finite-double arithmetic, not exact decimal or arbitrary-precision calculation.

Pearson uses shifted/scaled centered values, compensated covariance and scaled sums of squares. It requires at least three complete pairs as a pedagogical guard. Constant paired values, including heatmap diagonal constants, are unavailable. Only a numerical overrun within 1e-12 is clamped to [-1,1]. There are no p-values, confidence intervals, significance labels, causal estimates or method-selection tests. Pairwise deletion can produce different denominators and a matrix that is not positive semidefinite.

Box screening uses strict 1.5 × IQR fences when n>=4 and IQR>0. Whiskers normally end at observed non-outlier extremes, never at the fences. If a Type 7 interpolated quartile lies beyond that observed extreme, the displayed endpoint is clamped outward to the quartile so the whisker cannot reverse into the box. The table/export separately reports the observed non-outlier endpoints and display endpoints; flags still use the full-data IQR fences. Flagged values remain observations. When screening is unsupported (small n or zero IQR), the box remains descriptive and whiskers show the observed minimum/maximum; the table explicitly labels that different policy and outlier classification is unavailable. Up to 100 evenly spaced sorted outlier dots per group may be shown; exact counts use the full group.

Histogram membership compares with actual representable edges, including rounded boundaries. Constants have one zero-range bin; the table names the value. Bin counts sum to eligible n. Changing bins can change apparent peaks without changing observations.

Line dates are sorted on a derived copy. Multiple observations in a period/group require the student's explicit mean or sum; none is combined silently. Missing entire calendar periods break the line, including within a group. No interpolation, smoothing or forecasting is performed. A single period is a point, not a trend, with calendar-aware axis padding. More than 1,000 resulting points produces an actionable unavailable state requesting explicit coarser calendar aggregation or category filtering; no time observations are silently discarded.

## Categories and display sampling

Category identity uses case-sensitive original strings, including spaces. Tables and filters inspect the entire source frequency cache through ten-option pages and search. Empty selection means all categories only if within the chart's cap. Above the cap, explicitly choose a subset. Other categories are counted as filtered; no Other bucket is invented. Category/bar/box group order uses raw UTF-16 lexical order.

Scatter display sampling takes floor(i*(N-1)/(limit-1)) source-order positions, including endpoints. It is deterministic and is not a representative statistical sample. The inline disclosure states shown/full n and the selection method. Domains, overlap counts and Pearson use every eligible pair. Paginated/exported scatter data contain every eligible pair, not merely displayed points. A display sample can miss unusual observations.

## Recommendations and interpretation

The deterministic recommendation engine checks available numeric/category/date types and ranks compatible charts by goal: relationship, distribution, group comparison, frequencies, change over time or several associations. Defaults are visibly selected, not an automatic finding. Initial category choices prefer a non-identifier when available. Each suggestion explains suitability, a question, limitations and alternatives. A goal can require variables/design absent from the file.

Contextual notes distinguish **Observed** conditions from **Consider** methodological concerns: missing/invalid/filtered rows; display sampling; exact repeated scatter coordinates or possible nearby overplotting; group size differences; explicit aggregation; absent time periods; bin sensitivity; representable edges; zero-based bar axes; outlier dot limits; confounding and causation. No note proves bias or scientific validity. Aggregation can hide composition changes; unequal groups can be appropriate; outliers can be real.

## Accessible rendering

Recharts renders scatterplots with up to 400 display points, bars and lines without animation. Denser scatterplots use up to seven composite SVG paths with the same selected point geometry; full-table inspection replaces per-point hover in that dense mode. Custom SVG renders histogram intervals, statistical boxes and heatmap cells. Text labels, distinct scatter shapes, distinct line dash patterns, signed cell values and an explicit variable key carry information beyond color. Dense category/group/matrix charts scroll within a focusable labeled canvas rather than squeezing labels. Long visual labels are shortened; tables, inspector and methodology retain their full identity.

Every view has a captioned numerical table, at most 20 rows/page, and keyboard-operable Inspect buttons that announce exact values. This covers observations omitted from display sampling as well as unavailable reasons and group policies. Native selects, fieldsets, focus states and named regions support keyboard navigation. Automated browser/axe results and remaining real assistive-technology review are recorded in TESTING.md.

## Local exports

Four explicit downloads use constant safe names (`insightlab-<kind>...`), never user-derived paths:

- **SVG image:** self-contained safe vector markup from the same prepared plot values, with title, labels, source status, counts, legend, method note and sampling disclosure. No external references, scripts, HTML or embedded raw table. Text is XML-escaped and unsupported XML control characters removed.
- **PNG image:** the same SVG rasterized locally to 1000×690 using a browser canvas. No remote rendering service.
- **Visualization CSV:** all eligible scatter pairs (record index, derived numeric x/y and optional raw group label), or derived bins/category summaries/box summaries/periods/pairwise coefficients for other charts. This is not the entire raw dataset. Synthetic-example CSV filenames include a fixed synthetic marker. Unavailable numeric cells are empty with reason/policy fields. Full numeric precision is retained, independently of rounded UI display.
- **Methodology JSON:** version, applied settings, labels, source status, full variable identities, counts, summary, observed/potential notes, table schema and export limitations. Source status and full variable identities are included; no full raw table or automatic source filename inclusion.

CSV fields are quoted/escaped. Text starting with formula markers (=,+,-,@), including after whitespace/control prefixes, or leading tab/CR/LF is apostrophe-prefixed. Actual finite numeric values keep their signs. This changes only the export representation; raw values are untouched. This bounded mitigation is not a promise for every spreadsheet application. JSON is a data download, never executable HTML.

Portable images use a dedicated layout and may differ in tick spacing/legend layout from Recharts. Review labels and export contents before sharing; selected values and labels can still be sensitive. Methodology accompanies the image when interpretation needs more detail. Blob URLs are revoked after download and on component cleanup; intermediate PNG URLs are revoked in finally. Clearing/replacement prevents stale asynchronous exports from downloading.

## Worker and future-module contracts

`src/types/visualization.ts` defines ChartSpec, ChartModel, PlotData, counts, notes and download payloads. Requests extend the original jobId/requestId dataset protocol:

- chart(spec, offset) -> typed model, bounded marks and <=20 table rows.
- categories(columnId, search, offset) -> <=10 matching raw options and total.
- chart-export(spec, csv/json) -> safe local text and constant filename.

One prepared chart/table cache per accepted worker, keyed by the full applied spec, avoids recomputation on pagination/export of that view. It never reparses CSVs. A different spec replaces that cache. The root provider correlates all replies to the accepted job; UI effect generations discard obsolete chart/category replies. Dataset replacement resets settings through dataset identity. Cancellation retains the accepted worker, chart and settings. Ingestion remains visible for pending, canceled and error states.

Statistics Lab can reuse stable pure numeric/Pearson adapters and explicit pairwise policies. Evidence Checker can consume versioned model counts/notes with stated limits. A future inferential or evidence workflow needs its own validated contract; none is silently added here. Phase 4 requires separate authorization.

## Targeted box-plot reference

Accessed 2026-12-08: [Matplotlib boxplot_stats implementation, v3.10.8](https://github.com/matplotlib/matplotlib/blob/v3.10.8/lib/matplotlib/cbook.py). It bounds interpolated-quartile whiskers by the quartiles. InsightLab independently implements this display convention while also reporting observed non-outlier endpoints. The original stable-docs page was inaccessible through the research tool; the tagged primary source was read instead. No Matplotlib dependency or third-party code was bundled.
