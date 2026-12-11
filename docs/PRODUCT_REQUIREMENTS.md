# Product requirements

## Phase 7 implementation update (2026-12-10)

All six functional modules are implemented. Research Readiness provides a session research project, 24 versioned criteria across eight dimensions, actual profile/chart/analysis/evaluation references, deterministic gaps/dependency actions, scoped student decisions, contextual journal, presentation prompts, isolated computed synthetic project and local JSON/text/CSV reports plus manifest/print preview. No validity/grade score, generated student narrative, official current-rubric claim, AI, accounts, persistence or public deployment. Dataset/question/output/claim changes expose stale dependencies; old conclusions remain in their original journal context. Readiness default exports contain summaries only. [Authoritative scope and limits](RESEARCH_READINESS.md). Historical acceptance updates below are retained as history; Phase 8 requires separate authorization.

## Phase 6 acceptance update (2026-12-09)

Authorized Evidence Checker supersedes its historical inference deferral. Structured claim categories, explicit meaning/design/provenance confirmations, actual profile/chart/analysis registry snapshots, 30 versioned scoped rules, traceability, investigation/reflection, seven isolated computed demonstrations and safe local JSON/CSV/text reports are implemented. The engine checks structured inputs, never unrestricted prose or undisclosed analyses; no score, grade, causality proof or validity certificate. Evidence currency and assertions follow dataset/configuration changes explicitly. Dataset, Analysis and Chart contracts remain compatible. Research Readiness remains planned and needs separate authorization. [Rule and contract definitions](EVIDENCE_CHECKER.md).

## Phase 5 acceptance update (2026-12-09)

The user authorized Statistics Lab after approving Phase4, superseding the initial-MVP inference deferral and old Phase5 Readiness sequence. Eight computed workflows plus supported confidence intervals now have explained method selection, explicit study-design/measurement confirmations, validated pairing, diagnostics, typed exclusions, plots/numerical alternatives, conditional interpretation and local CSV/JSON. Distribution and analysis references are independent SciPy/closed-form/hand fixtures. Recommendations do not approve methodology; no research conclusions are generated. Shared data are not reparsed. Evidence Checker and Research Readiness remain informational and require separate authorization. See [method contract](STATISTICS_LAB.md) and [completion evidence](PHASE_5_REPORT.md).

## Phase 4 acceptance update (2026-12-09)

The user explicitly authorized all eight original Bias Explorer experiments, superseding the earlier three-experiment MVP cap. BIAS-01/02 now mean eight computed lessons: Simpson, sampling, confounding, correlation/causation, outlier sensitivity, misleading charts (five modes), missingness (three mechanisms), and multiple testing (independent/shared nulls with Bonferroni). Every lesson has objectives/difficulty, Predict → Experiment → Observe → Explain → Reflect, bounded controls, deterministic seeds/reset/replay, full numerical alternatives, references and limitations. No learner grading or real-world causal proof is generated. Dataset Doctor/Studio session isolation and prior regressions remain required. See [contract](BIAS_EXPLORER.md) and [acceptance evidence](PHASE_4_REPORT.md). The remaining three modules are informational; no next-phase authorization is implied.

## Phase 3 acceptance update (2026-12-08)

VIS-01 through VIS-04 are implemented: six actual chart types, compatible selectors and grouping, configurable bins, explicit category/time aggregation, zero-baseline bars, Type 7 boxes, pairwise Pearson heatmaps, chronological sorting/gaps, exact tables, educational recommendations, and local SVG/PNG/CSV/JSON exports. Missing/invalid/filtered/eligible/aggregated counts are explicit; display sampling never substitutes for full-data statistics.

Dataset Doctor remains the shared immutable ingestion/profile workspace. The full six-module vision is preserved; the other four modules remain informational. Bias Explorer and Research Readiness are later authorized phases; Statistics Lab and Evidence Checker remain beyond the initial MVP. No causal proof, arbitrary score, automatic cleaning, backend, persistence or public deployment is added. See [Phase 3 report](PHASE_3_REPORT.md).

## Phase 2 acceptance update (2026-12-08)

DATA-01 through DATA-06 and EXAMPLE-01 are implemented in Dataset Doctor: validated local CSV ingestion, immutable raw strings, full profiling, explicit compatible-numeric inspection, cancel/restart/atomic replacement/reset, and three documented synthetic examples. The original 5 MiB/20,000-row/100-column bounds are retained after measured worker/UI benchmarks. See [module definitions](DATASET_DOCTOR.md), [performance](PERFORMANCE.md) and [acceptance report](PHASE_2_REPORT.md).

Column completeness, histogram and raw-frequency previews support profiling; they do not fulfill the Phase 3 six-chart workspace criteria. VIS, BIAS and READY features remain future work. Statistics Lab and Evidence Checker remain beyond the initial MVP. No data-quality score, validity certificate, automatic repair or research answer generation is added.

Version 0.1, 2026-12-08. **Dataset Doctor is implemented; other student modules remain planned.**

## Purpose and learners

Help students formulate answerable questions, inspect data, explore patterns, recognize bias, and communicate evidence and limitations. The platform serves high school and community college beginners, undergraduate researchers, and educators. It complements instruction and human mentoring.

A successful learning session ends with a student explaining a data-quality decision, a suitable chart, a limitation, and a next research step in their own words. Learning effectiveness remains a hypothesis until reviewed with educators and learners; no outcome percentages are claimed.

## MVP journey

1. Read the landing page and privacy explanation; choose an original synthetic example or a local CSV.
2. Inspect the Dataset Doctor's profile, exclusions, warnings, and explanations.
3. Select a chart and variables; compare the chart with a table and explain its limitations.
4. Try a synthetic bias experiment: predict, manipulate, observe, reflect.
5. Complete the readiness prompts and explicitly download an observation report.
6. Clear the workspace. Reload discards unsaved work.

Main navigation: Home, Dataset Doctor, Visualization Studio, Bias Explorer, Research Readiness, About. Documentation and Privacy are secondary links. Tool routes share one in-memory dataset. The landing page may explain future modules in a clearly labeled roadmap, without fake working controls.

## Functional acceptance criteria

| ID         | MVP requirement and observable acceptance                                                                                                                                                                    |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| HOME-01    | Landing page explains audience, purpose, privacy, and independent status; every call to action has a real destination                                                                                        |
| DATA-01    | Accept one UTF-8 comma-separated .csv at a time, with BOM/CRLF/quoted fields supported; enforce 5 MiB, 20,000 data rows, 100 columns, 10,000 characters per cell, and 256 characters per header              |
| DATA-02    | Empty/header-only files, malformed quotes, inconsistent row widths, blank/duplicate headers, binary content, unsupported encoding, and exceeded limits produce actionable errors, not partial silent success |
| DATA-03    | Show data row and column counts, original headers, conservative inferred types, missing and unique counts, duplicate rows, constants, numeric summaries, potential outliers, and distribution previews       |
| DATA-04    | Show denominators, invalid/missing distinctions, policies, and reason text; source data never change automatically                                                                                           |
| DATA-05    | Permit explicit analytical type selection while preserving raw strings; identifiers such as 00123 remain text by default                                                                                     |
| DATA-06    | Support cancel, replacement, pagination, and clear; stale worker replies cannot replace newer data; a failed replacement preserves the prior accepted dataset                                                |
| VIS-01     | Provide scatterplot, histogram, categorical count bar chart, box plot, time-series line chart, and Pearson correlation heatmap                                                                               |
| VIS-02     | Require compatible variable types; show labels/units supplied by students, scales, usable and excluded n, and plain-language chart guidance                                                                  |
| VIS-03     | Histogram bins have explicit boundaries, bars use a zero baseline, time series require unambiguous dates and explicit handling of repeated times, heatmap cells show pairwise n                              |
| VIS-04     | Provide keyboard-accessible controls, text summaries, and an equivalent data table; dense scatterplots disclose any deterministic display sampling while full-data statistics remain exact                   |
| BIAS-01    | Eight working experiments as authorized in Phase 4; clearly mark synthetic data, assumptions, denominators and model limits                                                                                  |
| BIAS-02    | Controls recompute outcomes from a documented model, support reset/seed, and invite prediction and reflection; no canned results masquerade as computation                                                   |
| READY-01   | Cover question, dataset fit, methodology, charts, conclusions, limitations, communication, and ethics with Not reviewed / Needs work / Supported responses and evidence notes                                |
| READY-02   | Generate a local UTF-8 text and JSON report containing student responses, deterministic observations/recommendations, schema/rule versions, and non-certification language; no overall grade                 |
| EXAMPLE-01 | Bundle reviewed synthetic examples with provenance, codebooks, units, limitations, and deliberate quality issues identified                                                                                  |
| INFO-01    | About identifies Saugat Timalsina, independent portfolio status, limitations, and no DataJam affiliation; documentation explains workflows and statistical definitions                                       |

Limits are proposed defaults to benchmark and may be lowered with evidence. 5 MiB means 5 * 1024 * 1024 bytes. Row limit excludes one header and wholly blank physical records outside quoted fields. A row containing commas with empty fields still counts as a data row. Limits must abort parsing rather than silently truncate data.

## Nonfunctional requirements

- **Privacy:** local memory only; no file/response uploads, accounts, tracking, ads, AI answer generation, or default persistence. Confirm with network tests using canary data.
- **Accessibility:** target WCAG 2.2 AA through implementation and review; semantic landmarks, visible focus, keyboard operation, text/table chart alternatives, reduced motion, useful errors, and no color-only meaning. This is a target, not current conformance.
- **Responsiveness:** functional at 360 px mobile through desktop, 200% zoom, and 320 CSS px reflow; tables may scroll within labeled regions.
- **Performance:** proposed profiling budget <=3 seconds for the agreed 5 MiB/20,000-row fixture on a documented baseline machine, with responsive progress/cancel. This is unmeasured; record hardware/browser and revise limits if needed.
- **Reliability:** finite numeric outputs or typed unavailable states, deterministic seeds, explicit failures, source preservation, and no silent sampling of analysis.
- **Maintainability:** strict TypeScript, pure computation, typed worker contracts, pinned dependencies, independent fixtures, living docs.

## Beyond the MVP

Statistics Lab will eventually guide descriptive methods, Pearson/Spearman correlation, regression, group comparisons, t-tests, chi-square tests, assumptions, and limitations. The MVP heatmap computes exploratory Pearson coefficients only; it is not a test-selection engine.

Evidence Checker will later combine versioned deterministic rules and self-assessment. It cannot establish scientific validity or find every methodological error. The MVP checklist does not perform automated research validation.

Additional bias lessons: confounding as a standalone activity, outlier sensitivity, misleading scales, missing-data bias, and p-hacking. No backend, Python service, database, authentication, generative research assistant, automatic data cleaning, collaboration, or public dataset URL importer is in scope.

## Readiness alignment and validation

Use broad concepts from public DataJam guidance; see [research analysis](RESEARCH_AND_COMPETITOR_ANALYSIS.md). Do not copy weights, generate an official score, collect team identities, enforce competition deadlines, or claim that the checklist meets current competition requirements.

Before release, test the complete journey with reviewed examples and obtain educational feedback on explanations and charts. Any testing involving minors needs an appropriate consent and research process before recruitment; no student study is part of Phase 0.

## Decisions still open

Select an open-source license; confirm classroom browser/device constraints and desired lesson length; review conservative numeric/missing conventions with educators; validate the proposed chart scope and file limits; decide whether dual-theme support is worth its testing cost. These do not prevent Phase 1's foundation once the overall plan is approved.

## Phase 1 delivered status (2026-12-08)

HOME-01 and the foundation portion of INFO-01 are implemented: landing, audience/purpose, privacy/status explanations, original branding, About, Privacy, and Documentation. All six module overviews exist as informational pages; no student module is represented as operational.

Navigation now exposes Home plus an Explore the lab menu for all six modules, About/Our approach, Documentation, and Privacy in mobile/footer navigation. This reflects the explicit Phase 1 authorization and preserves the full product vision.

DATA, VIS, BIAS, READY, and EXAMPLE acceptance criteria remain unimplemented. The opt-in technical fixture verifies integration only and does not fulfill those product requirements. Phase 2 requires separate authorization.
