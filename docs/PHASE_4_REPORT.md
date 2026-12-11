# Phase 4 completion report — Bias Explorer

2026-12-09. Workspace: `<REPOSITORY_ROOT>`. Approved baseline: e60141c. All eight experiments are implemented; no next phase or public release has begun.

## 1. Experiments and interaction

| Lesson                     | Working capabilities                                                                                                                                  |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Simpson’s paradox          | Group sizes/separation/slope/noise; separate and pooled scatterplots, n/r/OLS; measured reversal status                                               |
| Sampling bias              | Fixed known population; SRS/convenience/unequal weights; n and repetitions; sample error, repeated distributions, bias/SD/RMSE and SRS theoretical SE |
| Confounding                | Explicit X/Y/Z equations and diagram; pooled/stratified/group-adjusted slopes; coefficient/noise/composition controls; nonidentifiable-state handling |
| Correlation & causation    | Common-cause/reverse/direct models; observational versus randomized assignment; actual r/group contrast and paired potential-outcome effect           |
| Outlier sensitivity        | Add, modify or remove one synthetic point; common axes; mean/median/sample SD/r/OLS before and after                                                  |
| Misleading visualizations  | Same source under truncated bars, unequal spans, bin changes, nominal lines and explicitly selected observations; honest reference beside each        |
| Missing-data bias          | MCAR/MAR/MNAR, expected rate/strength, calibrated probabilities, complete versus available means and actual group denominators                        |
| P-hacking/multiple testing | Calibrated null p-values, m/α/repetition controls, independent/shared tests, all/minimum reporting, theoretical/empirical FWER and Bonferroni         |

Every lesson has introduction/objectives/difficulty, Predict → Experiment → Observe → Explain → Reflect, optional private notes, seed/reset/replay/cancel, graphical and numerical views, assumptions/references and limits. Statistics are computed, never canned. There is no quiz score.

## 2. Statistical validation

155 unit tests pass, including all earlier references and 41 new cases. Independent fixtures verify the six-point Simpson reversal (r/slope −0.92 versus within-group +1), population mean 48 and convenience census 40, known adjusted slope 1, hand-derived intervention effects, extreme-point mean 8.25/median 1.5/slope 9.1, graph-source invariance, exact MAR probabilities/MNAR calibration and Bonferroni decisions. With 20 independent null tests at α = 0.05, theoretical FWER=0.641514077591458; Monte Carlo checks allow stated finite-simulation variation. All controls, extreme combinations and undefined statistics are covered. [Full model definitions and references](BIAS_EXPLORER.md).

## 3. Reproducibility

Version 1.0 uses a validated Park–Miller generator, default seed 20261209 and separate numbered streams. All eight pure models and production workers replay identical structured results for fixed settings within each tested engine. No timing enters a result. Exact transcendental last-bit identity across engines is not promised. Base populations/points stay fixed under relevant display/missingness/candidate/reporting changes.

## 4. Tests and build

**117 normal browser/integration tests passed**, three intentional legacy-fixture skips, 120 slots across Chromium/Firefox/WebKit, no retries. The final affected-module rerun also passed all 27 cases after the selective-view encoding correction. **21 separate opt-in foundation checks passed**, three opposite-build skips, then normal production restored. The opt-in suite runs serially after an observed two-window WebKit pointer-action issue; isolated cases and the full serial suite pass, with no assertion or engine excluded. Typecheck, lint, formatting, example synchronization and normal/opt-in production builds pass. The normal build retains 14 prerendered routes. [Commands and test limitations](TESTING.md).

## 5. Existing-module integration

Dataset Doctor/Visualization Studio retain their accepted session, worker and raw data. Browser tests visit/reset all eight experiments and return to the same 24-row dataset with exactly one import. Synthetic config/results are in a separate worker/page; learner notes never enter it. Shared summaries/Pearson/histograms/ChartCanvas are reused. Deliberate chart distortions cannot relax Studio rules. Home/Docs/About/Privacy now accurately show three available modules; the other three remain informational.

## 6. Performance and privacy

Measured worker medians span 4.9–140.6 ms; the largest selected UI replay was 810.6 ms with a maximum observed 24.0-ms main heartbeat gap on M5/24 GiB. [Per-lesson measurements and caveats](PERFORMANCE.md). No dependencies, accounts, backend, AI services, tracking or persistence were added. Inert-note and previous upload/chart canaries pass network/console/WebSocket/storage checks; notes also stay out of worker messages. These are bounded tests, not a security certification.

## 7. Visual evidence

Every experiment was inspected at 1440-px desktop and 390-px mobile. Evidence includes result panels, controls, library/overview, causal diagrams and all five misleading modes. Full selected axe scans and reflow checks cover every lesson at 1440/390/320 in all three engines. Small bar charts fit; tables scroll internally. Review corrected group color/shape swaps, mobile bar scrolling, small-threshold display rounding, duplicated comparison denominators and a transient Cancel layout. The delivery screenshot gallery contains the actual rendered PNGs; screenshot binaries remain outside tracked source.

## 8. Limits and educator review

These are bounded toy models, not empirical evidence. Null p-values are simulated from their calibrated distribution; no general raw-data testing engine, power/FDR/optional-stopping model, imputation or causal identification service is implied. Educator review is still required for age-appropriate language, misconceptions, conditioning/intervention, missingness and multiple-testing interpretation. No classroom trial, real Safari/VoiceOver study, low-memory hardware, heap/battery/multi-tab test or formal accessibility/security assessment was performed. The observed concurrent opt-in WebKit pointer issue is documented. No critical application defect remains in the verified workflows.

## 9. Git and scope

The final local commit and clean working-tree check are identified in the delivery report; use `git log -1` to inspect the phase commit without a self-referential ID in tracked text. No remote configuration, push or deployment. Existing portfolio/academic-permission boundaries remain unchanged. The six-module product vision is preserved.

## 10. Study topics

Study covariance decomposition and Simpson’s paradox; sampling frames/selection versus variance; conditioning versus intervention and confounding assumptions; regression leverage/resistant statistics; axis/bin/selection choices; MCAR/MAR/MNAR and sensitivity analysis; p-values/FWER/Bonferroni/dependence; Monte Carlo error; reproducible pseudorandom streams and worker cancellation. Trace one pure model into its worker reply, chart and numerical table, then reproduce its independent fixture by hand.

## 11. Readiness for Statistics Lab

The reusable pure-calculation contracts, typed unavailable states, worker lifecycle, numerical alternatives, privacy boundary and regression coverage provide a sound base for a separately authorized Statistics Lab. Before implementation, define validated tests, study-design assumptions, effect sizes/uncertainty and educator-reviewed guidance. **Statistics Lab has not begun and requires explicit authorization.**
