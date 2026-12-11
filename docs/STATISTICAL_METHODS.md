# Statistical methods and reproducibility

## Phase 5 inferential record (2026-12-09)

The authorized Statistics Lab now implements eight analysis workflows and supported mean/difference/coefficient/Pearson-correlation intervals. [Statistics Lab](STATISTICS_LAB.md) is the authoritative engine1.0 record of formulas, assumptions, numerical ranges, tails/quantiles, exact/Monte Carlo/asymptotic rank inference, pairing, exclusions, effect sizes, confidence estimands, reference provenance and limitations. Earlier statements describing all inference as future work are historical. No causal identification or future Evidence Checker is implied.

## Phase 4 model record (2026-12-09)

All eight Bias Explorer models are implemented. [Bias Explorer contract](BIAS_EXPLORER.md) is the authoritative version-1.0 record of equations, controls, assumptions, reference fixtures and educator-review limits. It supersedes the historical three-experiment planning sketch and success-rate Simpson example in this document. The implemented Simpson lesson uses continuous paired measurements to meet Phase 4 scatterplot/regression requirements. Shared descriptive statistics are reused; calibrated-null Uniform p-values are a probability simulator, not a Statistics Lab test engine. Inferential analysis of student data remains future work.

## Phase 3 calculation record

All six chart transformations and their independent references are implemented. Pearson uses pairwise complete observations, n>=3, shifted/scaled centering and compensated covariance; constants (including diagonal constants) are unavailable. Group means/sums expose contributing counts. Type 7 box quartiles use observed fence-limited whiskers with quartile-clamped display endpoints where interpolation requires it; observed extremes are reported separately. Unsupported IQR screening explicitly uses range whiskers. Histogram counts use the actual representable edges. Line charts sort UTC calendar periods, require explicit aggregation for repeats, and break across absent periods. Single-period axes pad by a calendar unit, not a percentage of Unix time.

Numeric inference still protects mixed columns and possible identifiers; no Studio control silently overrides that policy. A 1,000-point deterministic scatter display retains full-data domains/r and a complete eligible-value table/export. Twelve-column heatmaps show pairwise denominators separately from complete-across-all counts. [Visualization Studio](VISUALIZATION_STUDIO.md) defines all caps, missing/invalid/filter classifications, edge states, recommendations and export policies.

Independent references cover r=+1/-1/0 (including a nonlinear zero-r example), large-offset and extreme-scale stability, constant/insufficient pairs, [1,2,3,4,100] quartiles/whiskers/outlier, explicit histogram boundaries/counts, raw categories/means/sums, date sorting/repeated-period aggregation/calendar gaps/year zero, and full-data results behind display samples. No inference test or causal model is implied by these descriptive calculations.

## Phase 2 calculation record

Production numeric code is `src/lib/statistics/numeric.ts`, separate from the historical simple-statistics fixture. It uses shifted/scaled compensated means, scaled sample SD, n-1 variance, Type 7 quartiles, strict 1.5 IQR fences with n>=4 and IQR>0, and explicit unavailable states. No row is removed. Decimal/scientific grammar, leading-zero/unsafe-integer protection, raw category identity and denominators are defined in [Dataset Doctor](DATASET_DOCTOR.md).

Independent expected values include [1,2,3,4,5] mean/median=3, sample variance=2.5, SD=1.5811388300841898, Q1=2/Q3=4; [1,2,3,4] Q1=1.75/Q3=3.25; [1,2,3,4,100] fences=-1/7 with only 100 flagged. Tests cover constants, n=0/1, fence equality, large offsets, underflow/overflow, input immutability and histogram count conservation. The three synthetic dataset characteristics are checked independently.

Subnormal nonzero inputs below 2.2250738585072014e-308 keep observed min/max/range when finite but make derived summaries unavailable. Underflowing variance and overflowing ranges/fences are unavailable rather than false zero or Infinity. Display rounding uses seven significant digits and scientific notation for extreme values; raw strings remain exact. These safeguards are not arbitrary-precision computation.

Version 0.1, 2026-12-08. **Phase 2 profiling contracts are implemented and tested. Chart-workspace and exploratory correlation contracts are implemented in Phase 3; inference and simulations remain future work.**

## Representation and inference

Preserve raw cell strings. A wholly blank physical record outside quotes is skipped and counted separately; a delimiter-only record remains a data row. Blank or whitespace-only cells count as missing. Other strings, including NA, N/A, null, and -, remain literal values unless the student explicitly selects an additional missing-token policy. Never assume zero means missing.

For numeric inference, inspect every nonmissing value, require a finite decimal/scientific representation, and keep leading-zero identifiers and integers outside JavaScript's safe integer range as text. Do not use parseFloat on prefixes or silently accept currency/grouping punctuation, Infinity, NaN, or locale-dependent decimals. Mixed recognized numeric/text columns are labeled mixed with an explanation; their default display uses raw frequencies. A student can select a numeric view; invalid values are then counted separately from missing ones and excluded only from that view.

Default date inference accepts validated ISO calendar dates (YYYY-MM-DD) only, stored as date strings with explicit UTC plotting conversion. Ambiguous dates remain text. All-missing columns have unknown type. A constant column has exactly one distinct nonmissing raw value; report all-missing separately. Unique counts exclude missing and use original case-sensitive strings; no silent whitespace normalization. Analytical transformations do not change the raw table.

## Profiling definitions

- Data rows exclude the header and skipped wholly blank physical records.
- Duplicate count is the number of excess exact row occurrences after the first, based on all parsed raw fields. “Two identical rows” means one duplicate. Use structural tuple comparison or unambiguous serialization, not naive delimiter joins or unchecked hashes.
- Missing percent is missing cells / data rows for that column; n=0 gives an unavailable state, never division by zero.
- Unique/constant checks use the documented raw-value policy. “1” and “1.0” remain different raw strings even if both become the same numeric value.
- Numeric summaries expose usable n, missing n, invalid n, minimum, maximum, mean, median, Q1, Q3, sample variance, and sample standard deviation.
- Potential outliers are learning prompts, not errors or removal instructions.

## Calculation contract

For finite numeric observations x_1 ... x_n:

- Mean = sum(x_i)/n, with a numerically stable strategy.
- Sample variance = sum((x_i - mean)^2)/(n-1), using a stable two-pass or Welford implementation; sample standard deviation is its square root. n<2 is unavailable.
- Quantiles use **Hyndman-Fan Type 7**: sorted values, zero-based h=(n-1)p, j=floor(h), g=h-j; interpolate (1-g)x_j + g*x_(j+1), with endpoints handled explicitly. For n=1 all quantiles equal the observation.
- IQR=Q3-Q1. Flag values strictly below Q1-1.5*IQR or strictly above Q3+1.5*IQR when n>=4 and IQR>0. Otherwise show an insufficient/zero-spread explanation rather than an automatic outlier classification. The n>=4 gate is our pedagogical guard, not a universal statistical theorem.
- Box plot whiskers use observed non-outlier extremes, clamped outward to an interpolated quartile if needed to keep endpoints outside the box. Report observed and display endpoints separately, with flagged values separate. This Phase 3 refinement supersedes the original observed-only display plan; see the targeted reference in VISUALIZATION_STUDIO.md.
- Pearson r = sum((x_i-x_mean)(y_i-y_mean)) / sqrt(sum((x_i-x_mean)^2)*sum((y_i-y_mean)^2)). Use paired complete finite values. Require n>=3 in the UI, although the mathematical coefficient can be computed at n=2. A constant variable is unavailable, including on the heatmap diagonal.
- Near-constant and very large-magnitude values need numerical-stability warnings. Reject nonfinite intermediate results rather than displaying them. Clamp r to [-1,1] only for a documented tiny floating-point overrun, not to hide a wrong calculation.

simple-statistics is a candidate implementation aid, not an oracle. Validate its sample-variance, correlation, and quantile semantics. A Type 7 adapter may be needed. No p-values, confidence intervals, significance labels, causal claims, or test-selection advice are in the MVP heatmap.

## Chart-specific transformations

Dataset Doctor histogram: ceil(sqrt(n)) bins capped at 30, reduced when edges cannot be represented distinctly. Visualization Studio additionally supports 1–50 explicitly selected bins. Use equal-width bins [lower,upper), with the final bin including the maximum. Constants get one labeled bin. Counts must sum to eligible n.

Bar chart: counts per categorical value, missing separated; if too many categories, ask for a selection instead of silently dropping categories or constructing “Other.”

Line chart: require a time/date column and numeric measure; sort a derived copy. Duplicate times require an explicit aggregation choice (mean or sum) with counts and rationale; never imply interpolation through absent observations. No automatic causal or trend forecast.

Heatmap: Pearson r on pairwise complete values; each cell shows its own n and exclusion policy. Pairwise sample sizes can differ and the resulting matrix need not be positive semidefinite. A display cap of 12 selected numeric columns limits clutter and work; students choose which columns, never silent selection.

Scatterplot: numeric pairs with exclusions disclosed; an optional deterministic display sample is labeled with shown/full n. All summary calculations still use the full eligible data.

## Independent reference examples

The univariate, missingness and duplicate reference examples below are implemented tests in Phase 2. The correlation reference cases are implemented in Phase 3.

| Input / case                         | Expected result                                                                      |
| ------------------------------------ | ------------------------------------------------------------------------------------ |
| [1,2,3,4,5]                          | n=5, mean=3, median=3, Q1=2, Q3=4, sample variance=2.5, sample SD=1.5811388300841898 |
| [1,2,3,4]                            | Type 7 Q1=1.75, Q3=3.25                                                              |
| [1,2,3,4,100]                        | Q1=2, Q3=4, fences -1 and 7; only 100 flagged                                        |
| [7,7,7]                              | mean=7, sample variance=0, IQR=0; outlier classification unavailable                 |
| [5]                                  | mean/median/Q1/Q3=5; sample variance/SD unavailable                                  |
| [] or all missing                    | counts available; numeric summaries unavailable                                      |
| x=[1,2,3], y=[2,4,6]                 | r=1; reversing y gives r=-1                                                          |
| x=[-1,0,1], y=[1,0,1]                | r=0 despite a nonlinear relationship                                                 |
| x=[1,missing,3,4], y=[2,9,6,missing] | two eligible pairs; UI correlation unavailable under n>=3 guard                      |
| Raw rows [a,1], [a,1], [b,2]         | row count=3, duplicate excess count=1                                                |
| Cells [empty, whitespace, 0, NA]     | missing=2, raw unique nonmissing=2; NA stays literal by default                      |

Counts compare exactly. Well-conditioned numeric reference cases use absolute/relative tolerances around 1e-10, adjusted and explained for scale. Large offsets, near-constant values, tied ranks in future Spearman, negative values, overflow, and unsafe integers need separate edge cases.

## Synthetic experiment specifications

**Simpson's paradox:** use an original invented two-stratum success-rate example. Baseline: easier stratum A=18/20 (90%), B=72/90 (80%); harder stratum A=24/80 (30%), B=2/10 (20%). A is higher in each stratum, yet combined A=42/100 (42%) and B=74/100 (74%). This is an original synthetic construction, not a real treatment study. Change stratum allocation while preserving within-stratum rates where possible; use integer successes/trials and expose actual rounded rates. Zero denominators are unavailable. Always show grouped and aggregate counts together. A reversal explains aggregation and confounding; it does not establish a causal effect.

**Correlation versus causation:** a versioned synthetic common-cause model Z -> X and Z -> Y, e.g. X=aZ+noise_x and Y=bZ+noise_y with independent seeded noise and no X -> Y edge. Let students change common-cause strength/noise and compare observational association with a simulated do(X) operation that replaces X's generating equation while leaving Z and Y unchanged. Explain that the intervention behavior follows the model's stated assumptions, which observational correlation alone cannot establish. Zero-noise/constant settings require unavailable states.

**Sampling bias:** generate a fixed finite synthetic population with two clearly labeled groups, unequal outcome means, and known population mean. Let students change group inclusion probabilities and sample size, compare simple random sampling with unequal selection, and observe sample-versus-population composition and mean error. Use sampling without replacement. A large biased sample can remain biased; one random sample need not equal the population. Repeated trials and seeds make variation inspectable. Zero eligible population/small groups must be handled explicitly.

Every experiment exposes its synthetic status, model version, seed, parameters, denominators, and reset. Calculation tests should verify invariants, not a hardcoded visual result.

## Future methods

Statistics Lab will require separate validated contracts for Spearman ties, regression assumptions, independent/paired samples, Welch versus pooled t-tests, chi-square expected counts, missingness, multiplicity, effect sizes, and uncertainty. Do not smuggle inferential recommendations into the exploratory MVP.

## References

Accessed 2026-12-08: [R sample quantile definitions](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/quantile.html), [NIST box plots and fences](https://www.itl.nist.gov/div898/handbook/eda/section3/boxplot.htm), [SciPy Pearson definition and constant-input behavior](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.pearsonr.html). The additional minimum-n/UI guards above are InsightLab design choices, not claims that those references mandate them.

## Phase 1 reference adapter (2026-12-08)

src/lib/statistics/summarize-reference.ts wraps simple-statistics mean/sampleVariance, preserves the input, and rejects n<2, non-finite inputs, and non-finite output. Unit tests independently verify [1,2,3,4,5] -> n=5, mean=3, sample variance=2.5; constants, insufficient samples, invalid numbers, and overflow are covered.

A dedicated worker computes the same fixture from a parsed synthetic CSV and drives a real scatterplot. These are integration checks, not Dataset Doctor summaries or Statistics Lab. Quantiles, outlier classification, Pearson/Spearman, inference, and bias models remain unimplemented. No general-purpose numeric coercion policy should be inferred from this two-column fixture.
