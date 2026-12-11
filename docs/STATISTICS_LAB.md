# Statistics Lab — engine and result contract 1.0

Implemented in authorized Phase 5 from baseline 58aca05, 2026-12-09. Eight analysis workflows plus confidence intervals for explicitly named estimands. This authorization expands the earlier MVP and roadmap; Evidence Checker and Research Readiness remain informational. No subsequent phase or public release is authorized.

## Learning and method selection

The workflow begins with the research objective, compatible variable types and counts, group count, comparison structure, and study design. Recommendations name the question, rationale, assumptions, limitations and alternatives; they are starting points, not methodological approval. The complete method library remains available without silently substituting tests.

Students explicitly supply observational/randomized/nonrandomized design, independence between units, probability/convenience/unknown sampling, measurement-scale suitability, and alignment or pairing information. Parametric inference additionally requires a justified distribution/error model. Regression requires a linear conditional mean and constant error variance; classical ANOVA requires a common-variance justification. Changing the method, variables, pair-ID column or selected groups resets method-specific confirmations. A CSV cannot establish these design facts.

Point estimates, descriptive summaries and appropriate plots remain available while inference is withheld. Clustered/repeated-unit designs are not analyzed as independent rows. Sampling information controls generalization warnings rather than promising that a model-based p-value repairs nonrepresentative sampling. Even reported randomization needs allocation, adherence, attrition and measurement review. No automatic causal claim, validated conclusion, significance badge or research answer is generated.

The results follow five questions: what was calculated; how to read estimates/units/uncertainty; which assumptions matter; what cannot be concluded; what to investigate next. Related Bias Explorer links select the relevant lesson using a fixed, whitelisted hash. Dataset Doctor and Visualization Studio retain the same accepted dataset.

## Architecture and data boundary

- `src/types/analysis.ts`: versioned configuration, input, result, interval, notice, graphical and paged-table contracts.
- `src/content/statistical-methods.ts`: educational method library, default settings and explainable recommendations.
- `src/lib/analysis/input.ts`: bounded configuration validation and immutable selection from the existing accepted table. No reparsing or type coercion.
- `src/lib/analysis/distributions.ts`: original log-gamma, incomplete-beta/gamma, Student-t/F/chi-square survival functions and t quantile inversion.
- `src/lib/analysis/statistics.ts`: independently testable rank, correlation, regression and comparison calculations, reusing shared summaries/Pearson/seeded randomness.
- `src/lib/analysis/engine.ts`: denominators, estimates, inference gates, diagnostics, intervals, full tables, bounded plots and structured explanations.
- `src/lib/analysis/graphics.ts`, `export.ts`: chart adapters, paged numerical alternatives, and safe local CSV/JSON.
- `src/workers/dataset.worker.ts`: new `analysis-input` query selects values from the accepted table. Pair-ID validation happens here, across the complete source.
- `src/workers/statistics.worker.ts`: independently cancellable computation; retains full derived tables for paging/downloads and clears a prepared result before a failed run can expose it.
- `src/features/statistics/`: configuration, study-design confirmations, worker lifecycle, progressive results, diagnostics and explicit downloads.

The source worker sends only selected numeric/category values, logical source-row numbers, configuration and provenance. Raw values of the selected pair-ID column and the File/filename do not enter the analysis worker. Full derived observation tables remain in that worker; replies include at most 20 table rows and 1,000 deterministic scatter points, with statistics computed on all included observations. Included source-row indices and bounded plots accompany the result. Counts refer to data records excluding the header, not physical file line numbers.

Draft edits mark the last applied result stale and disable paging/export; its configuration remains inspectable. The last prepared worker can remain alive for that snapshot while draft settings change. A new Run, Cancel, dataset replacement/clear or page unmount terminates it and rejects pending requests. Generation/request IDs reject genuinely delayed stale replies. Extraction has the existing 5-second dataset-query limit; the entire analysis run has a 10-second watchdog. Cancel never terminates the accepted dataset worker. Explicit download promises also have generation guards and object-URL cleanup.

No account, server data path, telemetry, AI service, database, external renderer, persistence or new application dependency was added. Browser workers/message copies consume memory; the inherited file caps are not a heap guarantee. Clear/unmount releases application references, not forensic memory erasure. Derived-record exports are optional and can contain sensitive labels/values, so the interface explains what is included.

## Supported inputs and exclusion policy

The existing CSV caps remain 5 MiB, 20,000 data rows, 100 columns, 10,000 UTF-16 units/cell and 256/header. Numeric selectors accept inferred numeric, non-identifier measurements only. Mixed/protected-code/identifier columns are not coerced. Spearman supports numeric ordinal measurements only when the learner justifies their ordering. Category selectors accept non-identifier categorical/boolean variables, preserving original raw labels, case and whitespace. Maps/internal IDs protect prototype-like names.

Required-variable missingness is checked first; invalid numeric values second; explicit group filtering third. These mutually exclusive exclusions sum with included rows to the source-row total. Blank/whitespace is missing; literal NA remains a literal label under the existing Dataset Doctor policy. Correlation/regression/paired analyses require complete X/Y pairs. A missing group excludes a row only when grouping is selected. Descriptive summaries can be ungrouped or grouped; independent comparisons use one numeric outcome and a categorical grouping variable. At most eight selected groups; Welch requires exactly two explicit groups in selection order (A minus B); ANOVA supports 2–8. No category is silently pooled.

**Paired analysis is wide-format only:** one source row per nonmissing, unique unit ID, with X and Y on that row. The ID column must differ from both measurements. Every source ID is checked, including rows whose measurements would be excluded. Missing/duplicate IDs reject the analysis; long-format repeated rows are not matched by order or silently deduplicated. The learner must confirm that those measurements actually belong to the same unit and that distinct units are independent. Validation cannot prove the scientific correctness of recorded IDs.

Chi-square supports 2–10 observed categories per variable, one observation per independent row. It does not interpret a frequency-weight column or an aggregated table as raw independent units. Primitive contingency calculations reject negative/noninteger counts, ragged tables, zero margins and totals over 20,000.

## Numerical conventions and probability calculations

All tests are two-sided against the stated zero/equality/independence null; directional tests, nonzero-null margins and automated test substitution are not supported. Confidence levels are 90%, 95% or 99%. Mean/sample SD/variance, Type 7 quantiles, histograms and IQR screens reuse Dataset Doctor. Pearson uses the shared shifted/scaled compensated calculation and requires at least three pairs with variation in both variables.

Parametric calculations use centered/compensated sums and finite-number guards. Welch mean differences and ANOVA between-group sums use a common origin to preserve large-offset differences. Regression residuals are computed in centered coordinates to avoid cancellation; displayed fitted values may have ordinary last-bit rounding. Regression rejects predictor spans at or below 64 machine epsilons relative to the predictor offset. Parametric primitives conservatively require nonzero input magnitudes in [1e-100,1e100], or zero; unsupported scales return a clear rescaling request. Shared descriptive/Pearson utilities retain their own wider finite-precision policies. No arbitrary-precision computation is claimed.

The probability engine uses a nine-term Lanczos log-gamma approximation, a continued fraction for regularized beta, and a series/continued-fraction split for gamma survival. Student-t tails use a central expression only for |t|≤1 and direct tail evaluation elsewhere, avoiding both near-zero and small-tail cancellation. F survival uses an incomplete-beta identity; chi-square survival uses gamma Q. t critical values use bracket expansion and 90 bisection steps. Convergence is bounded at 10,000 iterations with relative criterion 2e-14; unsupported or nonconvergent calculations fail rather than return a fabricated number. See [NIST DLMF beta](https://dlmf.nist.gov/8.17) and [gamma](https://dlmf.nist.gov/8.9). Mathematical formulas/constants were used; no third-party implementation was copied.

Reported p-values below **1e-14** are a qualified upper bound (`<1e-14`), never a claimed exact zero. This includes tails beyond supported floating-point resolution. CSV/JSON preserve the qualifier. Display rounding uses five significant digits (four in scientific notation); calculations and exports retain full numeric precision. No portable last-bit identity across JavaScript engines is promised. Fixed input/configuration/seed replay is verified within each engine.

## Methods, formulas and limitations

### Descriptive statistics and mean intervals

Report n, mean, median, sample SD/variance, quartiles, min/max and distributions, optionally by group. Sample variance divides by n−1; Type 7 interpolation and histogram-edge rules remain the shared policies. A group-mean interval is `mean ± t_(1−α/2,n−1) × s/√n` for n≥2 and positive observed SD, conditional on the justified model. Zero observed SD does not establish zero population uncertainty; this implementation withholds its interval. Group intervals are individual, not simultaneous comparisons. [NIST mean intervals](https://www.itl.nist.gov/div898/handbook/eda/section3/eda352.htm).

### Pearson correlation

r is centered covariance divided by the two centered norms. The test of population correlation zero uses `t = r√[(n−2)/((1−r)(1+r))]`, df=n−2, and the two-sided t tail. Under suitable bivariate-normal assumptions, the approximate interval is `tanh(atanh(r) ± z_(1−α/2)/√(n−3))`, requiring n≥4 and nonperfect r. Constant variables, insufficient pairs, and |r| numerically within 1e-14 of one have unavailable inference where the model degenerates. r itself is retained when computable. r describes linear association, not arbitrary dependence, importance or causality. [R correlation definitions](https://www.stat.ethz.ch/R-manual/R-devel/library/stats/html/cor.test.html).

### Spearman rank correlation

Assign average ranks to every tie block and correlate the ranks; do not apply the no-ties shortcut. At least three pairs with variation in both rank vectors. Report ties as the number of observations belonging to tie blocks. Inference tests independent, exchangeable pairings using the absolute-rho statistic:

- n≤8: enumerate all n! labeled permutations, including duplicate rank arrangements with their correct multiplicities. p is the proportion with |rho_perm|≥|rho_observed| (1e-12 comparison tolerance).
- n=9–500: 4,999 seeded Fisher–Yates permutations using the existing validated Park–Miller generator, stream 75. Use the conservative plus-one estimate `(b+1)/(B+1)`, minimum 1/5000. Monte Carlo uncertainty/resolution remains; this is not an exact p-value.
- n>500: explicitly labeled large-sample Student-t approximation on rank correlation. Perfect/degenerate rank fits do not produce fabricated infinite statistics or zero p-values.

No general Spearman confidence interval is provided. The permutation null is stronger than merely zero rank correlation. The seed and procedure/count are recorded in every result/export. [SciPy Spearman limitations](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.spearmanr.html) and [permutation definitions/plus-one convention](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.permutation_test.html).

### Simple linear regression

Fit `slope = Sxy/Sxx`, `intercept = meanY − slope×meanX`; compute fitted values, centered residuals, SSE and df=n−2. `R²=r²` when Y varies; R² is undefined for constant Y. Residual standard error is `sqrt(SSE/df)`. Slope SE is that error divided by `sqrt(Sxx)`; intercept SE is error times `sqrt(1/n + meanX²/Sxx)`, evaluated with `hypot` for stability. Coefficient intervals are estimate±t×SE. The slope's two-sided test uses slope/SE. Both coefficient SEs and intervals, slope t/p, residual scale and observation-level fitted/residual values are available.

Inference assumes a linear conditional mean, independent, constant-variance errors and a defensible normal-error model. Perfect or numerically tiny residual variation relative to total variation (64ε squared threshold) withholds inferential SE/t/p/intervals while retaining fitted coefficients/values. Both the observed/fitted plot and residual-versus-fitted plot have equivalent tables; the observed X range is stated, and extrapolation/prediction/causality are not approved. No prediction or mean-response interval is implemented. [NIST linear least squares](https://www.itl.nist.gov/div898/handbook/pmd/section1/pmd141.htm).

### Welch independent-samples t-test

For two independent groups A/B with n≥2 each, effect=`meanA−meanB`, `SE=hypot(sA/√nA,sB/√nB)`. Let `w_i=(s_i/√n_i / SE)²`; Satterthwaite df=`1/[wA²/(nA−1)+wB²/(nB−1)]`. t=effect/SE; two-sided tail; interval=effect±t_critical×SE. This avoids overflow when forming fourth powers of SD. The primary effect is the unstandardized mean difference in outcome units; no universal importance threshold is supplied. One constant group can be computed if the other varies; both zero variances are degenerate. Welch does not require equal variances, but independence and a defensible distributional approximation still matter. [NIST two-sample test](https://www.itl.nist.gov/div898/handbook/eda/section3/eda353.htm).

### Paired t-test

After complete-source ID validation, one difference `d_i=X_i−Y_i` per complete unit. Effect=mean difference; `SE=s_d/√n`; df=n−1; t=mean difference/SE; CI=mean difference±t_critical×SE. Cohen’s dz=mean difference/sample SD of differences, with direction X−Y. n≥2 and positive difference SD are required. Constant differences yield unavailable inference, not an infinite t or a zero-width claim. The model concerns the distribution of within-unit differences; different units must be independent. Matching does not eliminate time trends, attrition or confounding. [NIST paired observations](https://www.itl.nist.gov/div898/handbook/prc/section3/prc311.htm).

### One-way ANOVA

2–8 groups, n≥2 each. `SSbetween=Σ n_g(mean_g−grandMean)²`, `SSwithin=ΣΣ(y−mean_g)²`; the implementation centers around a common origin. df1=k−1, df2=N−k; `F=(SSbetween/df1)/(SSwithin/df2)` and the F survival tail. Eta-squared=`SSbetween/(SSbetween+SSwithin)`, a descriptive sample effect, not a causal proportion. The full sums-of-squares table and individual group-mean t intervals are supplied. Zero within-group or total variation yields a clear degenerate-model state.

The learner must justify independent groups, the distribution/error model and common population variance. Observed SD differences are reported without asserting a passed/failed variance test. A significant omnibus test does not identify particular differing groups. No post-hoc comparisons, Welch ANOVA, robust substitution or automatic multiplicity adjustment is implemented. [NIST ANOVA overview](https://www.itl.nist.gov/div898/handbook/prc/section4/prc431.htm).

### Chi-square independence

From unweighted row-level records, observed O_ij, positive row/column margins and N; `E_ij=rowTotal×columnTotal/N`; `χ²=Σ(O−E)²/E`; df=(r−1)(c−1). Cramer’s V=`sqrt[χ²/(N×min(r−1,c−1))]`, uncorrected, descriptive; row and column percentages condition on their respective margins. No continuity correction or structural-zero model is supplied. Independence/mutually exclusive categories are design assumptions, not consequences of row placement.

The conservative workspace policy requires every expected cell≥5 for an asymptotic p-value. Sparse tables retain observed/expected values, percentages, χ² and V but withhold that p-value, directing students to a justified exact/Monte Carlo method elsewhere. Zero margins, fewer than two categories, excessive cardinality or unsupported counts return unavailable states. Categories are never silently merged. [R chi-square conventions](https://www.stat.ethz.ch/R-manual/R-devel/library/stats/html/chisq.test.html).

## Independent reference evidence and tolerances

`tests/fixtures/statistics-reference.json` records original numeric vectors and results generated with **SciPy 1.13.1**, versioned NumPy metadata and the original generator `scripts/statistics-reference.py`. SciPy is a locally available reference tool, not an application or npm-test dependency. Checked fixtures make normal tests independent of Python/network availability. No external dataset or implementation source was redistributed.

160 distribution/quantile cases span gamma arguments 0.1–10000; t df 1–19998 with central and tiny-tail values; three confidence levels; F numerator/denominator combinations through 19998 df; chi-square df 1–81. Nineteen method cases cover unequal sample sizes/variances, a single constant group, large offsets, exact tied-rank permutations, regression/SEs, Pearson intervals, paired intervals, ANOVA and chi-square without Yates. An additional independently enumerated 9!=362,880 SciPy reference calibrates the seeded Monte Carlo procedure. Closed-form Cauchy/exponential/F(1,1) tails, hand-derived intervals/ranks and translation invariants provide independent checks beyond library comparisons.

Numeric references use absolute 2e-10 plus relative 2e-9 tolerance. Nonzero survival tails below 0.5 additionally require relative error <3e-8; tiny tails are not validated by a large absolute tolerance alone. Monte Carlo validation uses five theoretical sampling SEs plus one count of resolution, not exact equality to an exact permutation probability. The existing canonical reference states validate the reused PRNG. Undefined cases, null/non-null/perfect relationships, constants, missingness, ties, sparse/zero-margin tables, invalid settings, finite extremes, group/row caps, stale states and export injection are separately tested.

## Result and export contract

`AnalysisResult` schema/engine 1.0 contains method/configuration; dataset identity/source and selected column identities/types; pairing-validation metadata; mutually exclusive counts and all included logical row indices; finite/typed-unavailable measures; p-value bound qualifiers; named intervals and levels/methods; bounded graphical and paged numerical models; observed versus design assumptions; warnings/limitations; inference status and reproducibility seed/procedure/permutation count. No dataset filename, automatic research conclusion or confidence score is included.

The worker retains `PreparedAnalysis.fullTables`. JSON exports omit graphical display samples and include complete supported derived tables plus the contract. CSV is an explicitly labeled long-form record of configuration/provenance/counts/results/intervals/assumptions/limitations/reproducibility and every derived table value. Text formula/control prefixes use the existing tested apostrophe escaping; derived numeric signs are preserved. Downloads use constant safe filenames, browser Blobs and revoked URLs. They are explicit and blocked while results are stale/canceled. Exported derived values and category labels can still be sensitive; no spreadsheet-app certification is claimed.

The typed contract is a foundation for separately authorized Evidence Checker and Research Readiness consumers. Neither future workflow has been implemented, and no analysis result is persisted or automatically transmitted to a later module.

## Review and methodological limits

Educator review remains required for recommendation wording, age/reading level, scale/design questions, handling convenience samples, permutation/null interpretation, interval meaning, standardized effects and multiplicity. Numerical/browser tests are not a classroom study or independent methodological approval. No normality certification, survey/cluster/mixed model, robust regression, generalized model, rank-test comparison, imputation, causal identification, post-hoc testing, power/FDR engine or unsupported interval is implied.

Full selected axe scans/reflow and native keyboard checks are bounded browser evidence, not formal conformance or real assistive-technology research. Direct SVG image labels preserve names/descriptions while avoiding a reproducibly isolated Firefox accessibility-tree crash caused by indirect SVG naming; final scans exclude no rule. Same-origin worker `blob:` resources are local browser resources, not external transmission. Real Safari/VoiceOver, classroom/low-memory devices, heap/battery/multi-tab stress, public hosting and formal security/regulatory assessment remain unverified. References accessed 2026-12-09. Independent portfolio project; academic submission requires explicit instructor permission for AI-assisted development.
