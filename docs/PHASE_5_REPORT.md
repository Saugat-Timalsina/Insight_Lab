# Phase 5 completion report — Statistics Lab

2026-12-09. Workspace: `<REPOSITORY_ROOT>`. Approved baseline: **58aca05**. Phase 5 implements all requested statistical workflows; Evidence Checker has not begun. Four tools are available and the complete six-module vision remains.

## 1. Implemented methods and capabilities

| Method                  | Working calculations and views                                                                                                                      |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Descriptive             | n, mean/median, sample SD/variance, Type 7 quartiles, min/max, distribution, optional group summaries and individual mean intervals                 |
| Pearson                 | Complete-pair n, stable r, two-sided t inference when justified, approximate Fisher-z interval, scatter and full pair records                       |
| Spearman                | Average tied ranks, rho, exact n≤8 permutations / seeded 4,999-draw plus-one n=9–500 / labeled approximation n>500; raw/rank scatter and full ranks |
| Simple OLS              | Slope/intercept, R², fitted values/residuals, SSE/error/SEs, slope t/p, both coefficient intervals, fitted line and residual plots                  |
| Welch independent t     | Two explicitly selected groups, n/mean/SD, raw A−B mean difference, Satterthwaite df, t/p/interval and group distributions                          |
| Paired t                | Validated wide-format unique unit IDs, X−Y differences, paired t/df/p/interval, Cohen dz, pair and difference views                                 |
| One-way ANOVA           | 2–8 independent groups, group summaries/individual mean intervals, SS/df/F/p, eta-squared, group boxes; no automatic post-hoc claims                |
| Chi-square independence | 2–10 categories each, observed/expected counts, χ²/df, supported p, uncorrected Cramer V, row/column percentages and count matrix                   |

Supported 90/95/99% intervals are explicitly named: means/group means, Pearson population correlation and regression coefficients, Welch/paired mean differences. No unsupported Spearman/effect/prediction interval is invented. Every analysis provides configuration, source/exclusion counts, charts with numerical alternatives, assumptions, limitations and five-part interpretation guidance. Objective, types/counts, group structure and study design inform recommendations; the full method library permits a deliberate choice without silent substitution.

The original Next.js/strict TypeScript/CSS design system, Recharts/native SVG and browser workers remain. Pure calculations are separated from input selection, probability functions, result construction and UI. No dependency was added: validated existing summaries, Pearson, histogram, seeded PRNG, CSV escaping and chart canvas are reused. Important files are `src/types/analysis.ts`, `src/lib/analysis/{input,statistics,distributions,engine,graphics,export}.ts`, `src/content/statistical-methods.ts`, `src/workers/statistics.worker.ts` and `src/features/statistics/`. [Complete definitions and architecture](STATISTICS_LAB.md).

## 2. Independent statistical validation

**361 unit tests pass**, retaining all 155 prior tests and adding 206. Original checked fixtures use SciPy 1.13.1 / NumPy 2.0.2: 160 distribution/quantile cases, 19 method vectors, and an independent 9!=362,880-permutation reference for Monte Carlo calibration. Hand-derived ranks/differences/intervals, closed-form distribution tails and translation invariants provide additional independent evidence. Normal tests require neither Python nor network access; `scripts/statistics-reference.py` records the optional reference process.

Tolerances: absolute 2e-10 + relative 2e-9; nonzero survival tails below 0.5 additionally require relative error <3e-8. Seeded Monte Carlo calibration allows five theoretical sampling SEs plus one count of resolution. Cases cover null/non-null/perfect relationships, constants, missing/tied values, small/unequal samples, unequal variances, sparse/invalid categories and large offsets/extreme scales. Stronger tail checks found and corrected cancellation rather than accepting zero under an absolute tolerance. p-values below 1e-14 are qualified bounds. [References, formulas and provenance](STATISTICS_LAB.md).

## 3. Assumption checks and their limits

Observed checks count exclusions, screen IQR extremes without removal, expose distributions/ranks/residuals/group SDs, verify pair IDs and expected counts, and detect insufficient/constant/unstable inputs. Design confirmations record independent units, suitable scales, aligned/paired measurements, study/sampling design and justified parametric models. Unknown/clustered designs or missing confirmations withhold inference while retaining supported descriptive results. ANOVA requires common-variance justification; regression requires a linear mean/constant-variance error model. Chi-square conservatively withholds asymptotic p if any expected cell is below five.

Software cannot prove independence, randomization, representativeness, correct IDs or a distributional model from CSV rows. No normality certification, outlier deletion, imputation, causal approval or automatic test replacement occurs. Interpretation distinguishes practical/statistical importance, confidence coverage, null hypotheses, p-values, sampling variability and multiplicity; nonsignificance is not proof of no effect. An omnibus ANOVA does not identify particular differing groups. Educator review remains necessary for wording, reading level, design questions, permutation nulls, interval/effect interpretation and multiplicity; no student/classroom study has been completed.

## 4. Cross-module integration

The same accepted Dataset Doctor session supplies selected inputs **without reparsing**. Tests exercise all eight methods and return through Doctor/Studio/Bias with exactly one import and unchanged source records. Dataset Doctor remains the data-quality reference; Studio supports exploratory charts; whitelisted links open relevant Bias lessons. Root accepted data survive canceled/failed analyses.

A versioned `AnalysisResult` schema/engine 1.0 records method/applied configuration, source identity/column types, pairing-validation metadata, included logical row indices and exclusive exclusions, results/intervals, assumptions/warnings/limits and seed/procedure provenance. Full derived records stay in the separate statistics worker; replies page 20 rows and bound plots to 1,000 deterministic points without sampling statistics. New Run/Cancel/unmount/dataset replacement terminates work; request/generation IDs and a watchdog reject stale work. Draft edits mark earlier results stale and disable exports/paging. The contract prepares a future authorized consumer; there is no Evidence Checker or Readiness workflow yet.

## 5. Tests and production build

| Verification                                         | Final result                                                                                                   |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Unit/reference/boundary/recommendation tests         | **361 passed**, eight files                                                                                    |
| Normal production browser/integration                | **156 passed**, three intentional legacy-fixture skips; 159 slots across Chromium/Firefox/WebKit, zero retries |
| Separately enabled Phase 1 foundation                | **21 passed**, three opposite-mode skips; all three engines, serial execution                                  |
| Typecheck, lint, formatting, example synchronization | Passed                                                                                                         |
| Normal and opt-in production build                   | Passed; normal mode restored; 14 prerendered routes                                                            |
| Accessibility/reflow                                 | Every method at 1440/390/320 pixels in every engine; selected full axe A/AA rules, no exclusions               |
| State/privacy/worker/export integration              | Passed, including true cancellation and deliberately delayed stale replies                                     |

All prior parser/profiling/chart/image-export/experiment regressions are retained. A final normal foundation rerun after the About-page copy correction also passed all 21 applicable cases, with three intentional fixture skips. Firefox's native accessibility-tree crash was isolated to indirect SVG naming and corrected with direct image labels/descriptions; no scan rule was bypassed. Serial opt-in execution retains the previously documented host-specific concurrent WebKit workaround. [Commands, scope and verification limits](TESTING.md).

## 6. Performance and privacy verification

The synthetic accepted source reaches **5 MiB, 20,000 rows and 100 columns together**. Three fresh workers per method produce medians of **15.1–57.6 ms**; a separate 500-pair / 4,999-permutation case takes **51.8 ms** median. Largest measured UI Run: **121.3 ms**; largest main-thread heartbeat gap: **31.7 ms** on Apple M5/24 GiB, desktop Chromium, no throttling. Worker timings include startup/cloning/computation/reply; UI includes extraction/render/automation through two frames. These are bounded local measurements, not latency percentiles or mobile/heap guarantees. [All samples and timing boundaries](PERFORMANCE.md); [raw measurements](phase-5-benchmarks.json).

Canaries in filenames, headers and categories remain inert and absent from requests, console and WebSockets; browser persistent stores stay empty. The source worker validates raw pair IDs without forwarding those values to the analysis worker; filenames never enter result/export contracts. No account, remote storage, tracking, external AI or server data path was added. Clear/unmount releases references without promising forensic erasure. Explicit local CSV/JSON includes configuration, counts, assumptions/limits, reproducibility and complete supported derived tables; labels/derived records may be sensitive. Formula/control-prefixed CSV text is escaped, downloads use safe filenames/revoked URLs, and stale results cannot export. [Privacy guarantees and limits](PRIVACY_AND_SECURITY.md).

## 7. Desktop and mobile screenshots

Each method's real result, configuration and focused plot was captured at **1440-px desktop / 390-px mobile** using an original 48-row synthetic fixture. Every chart and estimate panel was visually inspected, along with selection, configurations, full result/interpretation layouts and local scrolling. Dense ANOVA categories and wide tables intentionally scroll within focusable regions; small panels stack. These are actual computed outputs, not mockups.

A companion `outputs/phase-5/SCREENSHOTS.html` provides desktop/mobile image links for all eight workflows, estimates, configuration and plots. The source captures live in ignored `work/phase5-screenshots/`; student data are not part of the evidence. The delivery copy links directly to the gallery. Browser screenshots do not establish real mobile hardware or assistive-technology usability.

## 8. Known limitations and trade-offs

Conservative input/model limits deliberately return unavailable inference rather than false certainty: parametric nonzero magnitudes 1e-100–1e100, predictor-span precision guard, constant/near-perfect-fit guards, max eight groups and ten categorical levels per variable. Pairing is wide-format only, with one unique nonmissing ID per source row. Original source values are never rewritten. Mixed/identifier columns are not silently coerced; numeric ordinal scales need learner justification.

No clustered/survey/mixed model, multiple regression, robust/Welch ANOVA, rank-group test, exact sparse-table fallback, automatic post-hoc/multiplicity correction, power engine, missing-value imputation or unsupported CI is included. Spearman permutation inference has finite Monte Carlo resolution; its >500-pair approximation is explicitly labeled. Group-mean intervals are individual, not simultaneous. Chi-square V is uncorrected; no Yates or structural-zero model. Scatter display overlaps can conceal multiplicity and is capped separately from full numerical/statistical counts. Repeated analysis still requires a planned multiplicity strategy.

Session-only data sacrifices persistence; selected worker copies/full derived tables consume memory. No real Safari/VoiceOver, screen-reader-user/classroom study, low-memory hardware, heap/battery/multi-tab stress, hosting/CSP or formal security/regulatory assessment was performed. Mathematical tests and design checkboxes are not independent methodological approval. Educator review is required before classroom use. This remains an independent portfolio project; AI-assisted coursework needs explicit instructor permission.

## 9. Git commit and working tree

A meaningful local commit records this verified Phase 5 implementation and documentation after successful checks. The delivery copy records the exact resulting hash and clean working-tree check; the tracked report is part of that commit. No remote was configured, no push occurred and nothing was deployed publicly. Approved starting commit: 58aca0591c7fc49197b54b47a2e172ea96bddcfe.

## 10. Concepts for Saugat to study

1. Trace one accepted record through selection, missingness exclusions, worker computation, typed result, plot/table and safe export. Explain why parsing, input validation and study-design validation are different.
2. Derive mean/paired/Welch intervals and Satterthwaite df; compare an effect in outcome units with Cohen dz, eta-squared and Cramer V. Explain why sample size changes precision without establishing importance.
3. Compare Pearson linear association with tied average-rank Spearman; hand-enumerate a small permutation test and explain exchangeability, plus-one Monte Carlo p and finite resolution.
4. Derive OLS coefficients, residual SE and coefficient intervals; inspect residual patterns, leverage and extrapolation. Explain centered sums and floating-point cancellation using a large-offset fixture.
5. Interpret p under a stated null/model, confidence coverage over repeated samples and individual versus simultaneous intervals. Connect multiple analyses to the Bias Explorer lesson.
6. Explain why random sampling, randomized allocation and independent units answer different questions. Review missingness, selection, confounding and why a significant ANOVA needs a planned follow-up.
7. Walk through a distribution-tail reference test, its absolute/relative tolerance and an independently specified oracle. Then explain request IDs, generation guards, native worker termination and stale export prevention.

## 11. Readiness for Evidence Checker

The versioned typed result, finite/unavailable states, provenance, assumptions, warnings and local exports provide a reviewable foundation for the next phase. Before expanding scope, review this report and the educator-facing methodological limits. Evidence Checker should consume explicit structured results and learner reasoning without treating a p-value, checkbox or generated explanation as validated evidence. **Evidence Checker has not begun and requires explicit authorization.** Research Readiness remains planned; all six module roles are preserved.
