# Bias Explorer contract — model 1.0

Implemented in Phase 4, 2026-12-09, from approved baseline e60141c. All eight original experiments are present. The Phase 4 authorization supersedes the historical three-experiment MVP and success-rate Simpson sketch below older planning documents. The six-module vision is unchanged; Statistics Lab, Evidence Checker and Research Readiness remain informational. No later phase, publication or deployment is authorized.

## Learning workflow and architecture

Each lesson follows **Predict → Experiment → Observe → Explain → Reflect**. The library exposes objectives and difficulty; optional predictions/reflections support reasoning rather than scoring. Native sliders/selects change the actual bounded simulation. Results include full-data statistics, actual denominators, graphical views, paginated numerical alternatives, mechanisms, limitations and references. Missing/undefined values are typed unavailable with a reason. A numerical zero is never substituted for an undefined statistic.

- `src/content/experiments.ts`: educational prose, objectives, prompts, references and control definitions.
- `src/types/experiments.ts`: model/config/result/control contracts.
- `src/lib/simulations/core.ts`: validation, pseudorandom streams, bounded OLS, synthetic chart adapters and population/sampling helpers.
- `src/lib/simulations/models.ts`: eight pure data-generating processes. No UI, filesystem, network, clock, storage or student dataset input.
- `src/workers/experiments.worker.ts`: computation-only request/reply, correlated request IDs, safe error text.
- `src/features/bias/use-experiment.ts`: 120-ms debounce; terminate on change, cancel and unmount; active-request guard; 10-second watchdog; replay/error recovery. Previous completed runs are explicitly labeled until new controls apply.
- `src/features/bias/`: library/workbench, safe local notes, causal diagram, metrics, numerical paging and deliberately misleading lesson-only renderer.

Existing `summarize`, Type 7 median, sample SD, histogram, Pearson, chart geometry and `ChartCanvas` are reused. Experiment scatterplots opt into the existing compact path renderer, retaining every generated point and shape/group legend. Small experiment bars fit the available canvas width; Studio retains its high-cardinality scrolling policy. Group order is fixed across paired views, including the separate Simpson panels. Numbers use five significant digits (four for scientific notation); calculations and decisions retain full precision. Each numerical table renders at most 20 rows; full bounded results stay in page memory. Histograms expose actual boundaries/counts. Deliberate truncated bars and connected nominal categories have an isolated renderer: Studio's zero-baseline bar and chronological-line rules remain intact.

The experiment worker receives only `{id, seed, parameters}` plus request ID. Predictions/reflections never enter the worker. No simulation imports a File or accesses `useDataset`; no simulation reset, seed change or cancellation can clear/reparse/replace the accepted dataset. Browser navigation verifies a single dataset import through all eight resets. Notes/configurations are retained when switching lessons in the current page, clear when the page unmounts/reloads, and are not persisted. No synthetic export/replacement feature is included.

## Reproducibility and numeric policy

Model version **1.0**; default seed **20261209**. Park–Miller state `s ← 16807s mod 2147483647`; output `s/2147483647` in the open interval (0,1). Valid seed: integer 1–2147483646. Stream k starts at `1 + ((seed−1 + 104729k) mod 2147483646)`. Independent model inputs/repetitions use separate numbered streams. Stream zero matches the minimal-standard seed-1 states 16807, 282475249, 1622650073, 984943658, 1144108930. This is a deterministic educational PRNG, not cryptography or a certified independent-stream generator. Probability theory assumes ideal independent draws; finite pseudorandom simulations approximate it.

Same model version, seed and parameters yield the same structured result within each tested engine; clocks/timing do not enter results. Exact replay is verified in Chromium, Firefox and WebKit individually. Transcendental operations may differ in their last bits between engines; no portable bit-identity guarantee is claimed. Changing a display-only control, candidate point, missingness or reporting choice preserves the corresponding base observations. Replay repeats the current run; Next seed changes it; Reset restores only that lesson's defaults and notes. Invalid seeds retain the last valid configuration with an explicit message.

Pearson requires at least three finite pairs and variation in both variables. OLS includes an intercept, requires at least three finite paired observations and nonconstant X, and reports slope, intercept and r²; r² is unavailable for constant Y. OLS uses centered finite sums for these bounded synthetic ranges and rejects nonfinite/overflow results; it is not a general arbitrary-magnitude regression engine. SD uses n−1. Shared statistics never mutate inputs. No inferential confidence interval is implied by descriptive regressions.

## Models, controls and independent references

### 1. Simpson’s paradox

n 40–400; group A share 10–90%; d 0–6; shared β −2–2; uniform Y noise amplitude 0–2. Rounded whole group counts are shown. With t evenly spaced in [−1,1]: A has X=−d+t, Y=d+βt+E; B has X=d+t, Y=−d+βt+E. Separate A/B and pooled scatterplots show n, Pearson r and OLS summaries. A reversal message is conditional on measured signs, never assumed for arbitrary controls.

Independent six-point example: X=[−5,−4,−3,3,4,5], Y=[3,4,5,−5,−4,−3], corresponding to d=4, β=1, three per group and no noise. Within-group r/slope=1; pooled r/slope=−0.92; intercept=0. The UI canonical 40/40 case likewise reverses; setting d=0 removes that reversal. Aggregation blends within-group and between-group structure; neither stratification nor pooling is automatically the right scientific estimand. [Stanford Encyclopedia of Philosophy](https://plato.stanford.edu/entries/paradox-simpson/) discusses reversals and causal interpretation.

### 2. Sampling bias

Fixed N=1000: A=800, B=200, exact group means 40 and 40+gap (gap 0–60). Independent Uniform(−10,10) residuals are centered within each group; μ=40+0.2gap exactly, up to floating point. Base population uses a separate stream from selection. n=20–1000; 20–400 repetitions.

SRS uses equal positive weights, convenience weights A=1/B=0, unequal selection A=1/B=w (w 0–5). Draw independent keys −log(U)/weight and take the n smallest finite keys, without replacement. This exponential-race construction samples successively in proportion to remaining weights, equivalent to ordering U^(1/w) in the opposite direction. **Relative weights are not marginal inclusion probabilities**, and the displayed estimator is deliberately unweighted. See [Efraimidis, weighted sampling](https://arxiv.org/html/1012.0256v2), including its distinction between weight interpretations. [Statistics Canada](https://www150.statcan.gc.ca/n1/edu/power-pouvoir/ch13/prob/5214899-eng.htm) defines SRS and probability-sampling distinctions.

Compare population/sample group n and means, current error, repeated-estimate histogram, Monte Carlo average error (bias estimate), repeated sample SD and RMSE. Only SRS displays theoretical SE `sqrt[(1−n/N) S²/n]`, where S² uses N−1. Convenience's expected error is μA−μ=−0.2gap. Impossible n above the positive-weight frame returns unavailable, never a smaller silent sample. At gap=40, truth=48; an SRS census n=1000 gives mean48/SE0; a convenience census n=800 gives mean40/error−8. Equal weights reproduce SRS selections exactly. This does not implement survey weighting or a general estimator of unequal-sampling expectation.

### 3. Confounding

n 40–400; binary Z share 10–90%; δ 0–6, γ 0–10, β −2–2; independent U/E uniform amplitudes 0–3. X=δZ+U; Y=βX+γZ+E. Compare pooled/stratified regressions with within-Z centered regression. Adjusted slope is `Σ(X−X̄Z)(Y−ȲZ) / Σ(X−X̄Z)²`, equivalent to a common X slope in OLS with intercept and binary Z. All observations enter the adjusted estimate. Diagram arrows describe assumptions and may have zero coefficients.

With β=1 and E=0, adjusted slope is exactly1 for positive within-group X variation while confounding inflates the pooled slope; γ=0 also yields pooled slope1. U=0 makes X collinear with Z, so adjustment is unavailable. This model assumes observed correct Z, no hidden common causes, appropriate variation/overlap, independent disturbances and correct common-slope specification. Adjustment alone does not prove causality. See [Hernán & Robins, What If](https://miguelhernan.org/whatifbook).

### 4. Correlation versus causation

Independent Z~Uniform(−1,1), Ux/Uy~Uniform(−noise,+noise), noise 0–3; a 0–3; n 40–400. Models:

- Common cause: X=aZ+Ux; Y=aZ+Uy. No X→Y edge.
- Reverse causation: Y=Z+Uy; X=aY+Ux. Y→X, not X→Y.
- Direct effect: X=Z+Ux; Y=aX+Uy.

Balanced randomized assignment replaces X with ±dose (dose 0–3), removes incoming X arrows and preserves each unit's exogenous values. Show observational/randomized r, realized randomized mean difference, and the paired average potential-outcome contrast. Paired effect is 0 in common/reverse models and 2×dose×a in the direct model; realized group differences can deviate due to random imbalance. At dose0, r/group contrast are unavailable where appropriate. Hand checks with a=2,Z=3,Uy=4 yield Y=10 for common cause,7 for reverse,24 for direct at X=10; only direct changes under X interventions. Assumes consistency/no interference and the specified structural equations, not discovered causal facts. [What If](https://miguelhernan.org/whatifbook) is the educator reference.

### 5. Outlier sensitivity

Base n 40–200, evenly spaced X∈[−2,2], Y=βX+uniform noise; β −2–2, noise amplitude 0–2. Candidate X −20–20/Y −30–30 can be included, moved or removed. Base points remain fixed across candidate changes. Both plots share domains including the candidate location, even while removed. Tables compare mean/median/sample SD of Y, r and OLS before/after.

Independent base (0,0),(1,1),(2,2), plus (3,30): meanY=8.25, medianY=1.5, sample SD=sqrt(632.75/3), slope9.1/intercept−5.4. Removing the candidate restores every base statistic. Leverage, residual size and unusual Y are related but different concepts. No automated outlier classification or deletion advice is given. [NIST](https://www.itl.nist.gov/div898/handbook/eda/section3/eda35h.htm) explains why unusual valid observations need investigation rather than automatic removal.

### 6. Misleading visualizations

One seed fixes 60 observations in three nominal groups of20, X centers45/50/55; centered uniform X/noise produces exact group Y means96/100/104 through Y=60+0.8X+E. Five modes compare:

- Zero-baseline bars versus an explicitly labeled deliberate baseline0–95.
- Same scatter points/domains in X[30,70], with reference Y[80,120] versus a chosen Y span40–200 centered100. Correlation/numeric slope remain invariant; apparent steepness changes. A span40 reproduces the reference.
- Same Y with6 versus2–30 equal-width bins; all bins/edges/counts exposed.
- Bars versus a deliberately connected nominal-category line in alphabetical or descending order. No invented time/sequence.
- All points versus the explicitly displayed subset X≥cut (cut40–60), with full source retained and both denominators/regression summaries. At an empty subset correlation/regression are unavailable.

Purely visual changes preserve full-data summaries; selection changes subset summaries. Histogram appearance is bin-sensitive. Bars encode magnitude through length and need a meaningful disclosed baseline; nonzero line/scatter axes can appropriately emphasize variation. See [UK Government Analysis Function bar guidance](https://analysisfunction.civilservice.gov.uk/support/communicating-analysis/introduction-to-data-visualisation-e-learning/module-5-bar-charts/). Deliberate lesson renderers cannot relax Studio defaults.

### 7. Missing-data bias

Same known1000-unit population as Sampling, with Z always observed. r=expected missing fraction0–1; strength s0–1. Independent U masks Y if U<p_i.

- MCAR: p_i=r independent of Z/Y.
- MAR: δ=s×min(r/0.2,(1−r)/0.8); pA=r−0.2δ; pB=r+0.8δ. Probabilities are in[0,1] and population-weighted mean is r; conditionally on fully observed Z, missingness does not depend on Y. At r=.4,s=1, pA=.25,pB=1.
- MNAR: p_i=logistic(b+6s×standardized Y_i); 70 bisection iterations over b∈[−80,80] calibrate average probability r. Endpoint r0/r1 uses exact probabilities. Standardization uses complete mean/sample SD. At s0 both MAR/MNAR reduce to MCAR.

Display complete/available mean and error, expected versus realized missing fractions, group counts/probabilities/means, complete/available histograms, and masked Y as Missing in the row table. r1 gives no available estimate; r0 recovers complete truth. Calibration and monotonicity have independent invariant tests. Histograms use their observed ranges; read explicit bin boundaries before comparing shapes. Known truth is a simulation privilege. Observed data alone cannot generally settle MAR versus MNAR, and available-case validity depends on estimand/design. See [Carpenter & Smuk](https://pmc.ncbi.nlm.nih.gov/articles/PMC7615108/). No imputation, source deletion or mechanism classifier is implemented.

### 8. P-hacking and multiple testing

All nulls true; direct calibrated continuous-null p~Uniform(0,1), justified by the probability integral transform ([Stanford STATS200, lecture11, pp18–19](https://web.stanford.edu/class/stats200/Lecture11.pdf)). This avoids claiming a raw-data t-test or unsupported distribution library. m1–200 tests, α0–1, R100–2000 repeated families; at most400,000 draws/run. Each family has its own stream. Only its minimum and the first family's full p-values are retained. Reporting all/minimum uses the same generated family and leaves full family-wise metrics visible; the first family is never selected for significance.

Independent FWER q=1−(1−α)^m, computed stably with log1p/expm1. Bonferroni threshold α/m, adjusted p=min(1,mp), theoretical FWER1−(1−α/m)^m under independence. Perfect dependence shares exactly one p in each family, giving q=α and adjusted q=α/m. Bonferroni's union-bound guarantee ≤α does not require independence ([R adjustment documentation](https://search.r-project.org/R/refmans/stats/help/p.adjust.html)). Reject strictly p<threshold; continuous-null equality has probability zero in theory. PRNG discretization is acknowledged above. Monte Carlo SE=sqrt[q(1−q)/R], based on theoretical independent families.

Independent reference: m20,α.05 gives0.641514077591458. Families [[.001,.3],[.04,.8],[.8,.9]], m2,α.05 give raw2/3 and Bonferroni1/3. Simulated independent/shared cases are checked against theory with a five-SE tolerance (plus one count for rare adjusted events). α0 rejects none; α1 rejects every raw family. A p-value is not a hypothesis's posterior probability; selective reporting undermines interpretation ([ASA statement](https://www.amstat.org/asa/files/pdfs/P-ValueStatement.pdf)). No effect size, power, FDR, optional stopping or realistic partial-dependence simulation is implied.

## Educational and engineering review limits

Educator review remains required for age/reading suitability, misconceptions around conditioning versus intervention, missingness assumptions, FWER versus FDR/power, and whether prompts support transfer to real research. Computational tests and browser scans are not pedagogical validation, independent peer review, classroom trials, formal accessibility certification or empirical evidence. No student records or restricted academic sources were accessed. This remains an independent portfolio project; academic submission requires explicit instructor permission for AI-assisted work.

References were accessed 2026-12-09. No source prose/code/datasets were copied into the repository; implementations and synthetic fixtures are original. Performance/verification results are recorded separately in PERFORMANCE.md, TESTING.md and PHASE_4_REPORT.md. Real Safari/VoiceOver, low-memory classroom devices, heap/battery/multi-tab stress and public hosting remain unverified. Dependencies and input-file limits are unchanged.
