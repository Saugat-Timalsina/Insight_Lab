# Phase 10 statistical verification

Executed 2026-12-18, America/New_York. Application engines v1.0 are unchanged. Independent Python3.9, NumPy2.0.2 and SciPy1.13.1 are available offline; neither oracle generator imports application code. No formulas, conventions or inherited tolerances changed.

The original 33-method/99-probability fixture was regenerated in ignored isolation and reproduced exactly without overwriting historical data. The current application passed all 283 original scalar comparisons. Sixteen fresh cases add 78 passing comparisons, nine actual CSV/profile/analysis checks, six new hand-counted chart tests and invalid/boundary assertions. **361 current core scalar comparisons pass.** Numerical agreement does not establish valid study design.

[New raw expected/actual values](evidence/statistical-comparisons.json), [283 freshly re-executed historical comparisons](evidence/historical-reference-recheck.json), [new independent generator](../../scripts/phase10-statistical-reference.py), [assertions](../../tests/unit/phase10-verification.test.ts), [existing method contracts](../STATISTICAL_METHODS.md).

## Per-method contract

Implementation: src/lib/statistics/numeric.ts for summaries; src/lib/analysis/statistics.ts for inference; src/lib/profiling and src/lib/visualization for inclusion and charts. Every applicable fresh scalar passes; each actual number, expected number, tolerance error and status appears below.

### Mean, median, variance, SD

- Formula/implementation: Mean=sum(x)/n; sample variance=SS/(n-1); SD=sqrt(variance). Median is the 0.5 quantile.
- Assumptions and inclusion: Eligible selected numeric values; missing/invalid excluded explicitly, source retained. Singleton sample spread unavailable.
- Independent reference: NumPy mean/median/var(ddof=1)/std(ddof=1); n=4, constant, offset and n=20,000.
- Interpretation/limits: Description does not validate population inference; sample and population SD differ.
- Status: pass for supported outputs; typed unavailable/rejection guards retained.

### Quartiles, IQR, outliers

- Formula/implementation: Type 7: interpolate at (n-1)p. IQR=Q3-Q1; strict flags outside Q1-1.5IQR and Q3+1.5IQR.
- Assumptions and inclusion: Numeric view only. Flags and duplicate detection never remove source observations.
- Independent reference: NumPy quantile(method=linear), four-value Q1=3.5,Q3=4.5; fresh box Q1=4,Q3=5 with flags 2 and 10.
- Interpretation/limits: Different quartile definitions can legitimately differ; a fence is not an observed whisker.
- Status: pass for supported outputs; typed unavailable/rejection guards retained.

### Pearson correlation

- Formula/implementation: r=Sxy/sqrt(SSx*SSy); two-sided t test; approximate Fisher-z interval.
- Assumptions and inclusion: Complete selected numeric pairs; independence and suitable distribution/model needed for inference. Constants/perfect fits withhold unsupported inference.
- Independent reference: scipy.stats.pearsonr; explicit Fisher-z CI at n>=4. Shade r=-0.9429080709444058.
- Interpretation/limits: No causal or sampling-design inference follows from association.
- Status: pass for supported outputs; typed unavailable/rejection guards retained.

### Spearman correlation

- Formula/implementation: Pearson on average tied ranks; documented exact/seeded/large-sample inference policy.
- Assumptions and inclusion: Complete selected pairs. Match rank and p-value procedure, not just software name.
- Independent reference: SciPy rho; enumerate all 720 labeled-pair permutations for fresh tied n=6; tied n=701 rho.
- Interpretation/limits: SciPy default small-sample p is not used as an exact oracle. Larger-sample/seeded inference retains its approximation limits.
- Status: pass for supported outputs; typed unavailable/rejection guards retained.

### Simple linear regression

- Formula/implementation: Slope=Sxy/SSx; intercept=meanY-slope*meanX; R2=r2; residual SE and t parameter CIs.
- Assumptions and inclusion: Complete pairs; independent units and defensible linear error/variance model for inference.
- Independent reference: SciPy linregress on independently normalized data with coefficient/SE/CI unit rescaling; reciprocal1e-80/1e80 case.
- Interpretation/limits: No robust/cluster correction, prediction interval, causal interpretation or unsupported extrapolation. Oracle scaling prevents overflow, not application-derived expectations.
- Status: pass for supported outputs; typed unavailable/rejection guards retained.

### Welch t-test

- Formula/implementation: t=(meanA-meanB)/sqrt(sA2/nA+sB2/nB); Welch-Satterthwaite df and t CI.
- Assumptions and inclusion: Independent selected groups and eligible X/group records; at least2 per group, nondegenerate SE; no equal-variance assumption.
- Independent reference: scipy.stats.ttest_ind(equal_var=False), unequal n=3/5 and one constant group.
- Interpretation/limits: Raw difference is the implemented effect; no invented standardized Welch effect.
- Status: pass for supported outputs; typed unavailable/rejection guards retained.

### Paired t-test and dz

- Formula/implementation: d=X-Y; t=mean(d)/(sd(d)/sqrt(n)), df=n-1; dz=mean(d)/sd(d).
- Assumptions and inclusion: Entire-source IDs unique/nonmissing before complete-pair inclusion; independent units and appropriate difference model.
- Independent reference: scipy.stats.ttest_rel and independently calculated dz; worked mean=-1.6,t=-4,df=4.
- Interpretation/limits: No silent long-form matching; insufficient or identical differences withhold inference.
- Status: pass for supported outputs; typed unavailable/rejection guards retained.

### One-way ANOVA and eta2

- Formula/implementation: F=(SSbetween/(k-1))/(SSwithin/(N-k)); eta2=SSbetween/SStotal.
- Assumptions and inclusion: Eligible selected X/group records; independent groups, common-variance/model justification remains gated in UI.
- Independent reference: scipy.stats.f_oneway plus independent NumPy sums of squares, unequal group sizes.
- Interpretation/limits: Omnibus inference cannot identify pair differences or intervention effects.
- Status: pass for supported outputs; typed unavailable/rejection guards retained.

### Chi-square and Cramer V

- Formula/implementation: sum((O-E)^2/E); df=(R-1)(C-1); V=sqrt(chi2/(N*min(R-1,C-1))). No Yates correction.
- Assumptions and inclusion: Both selected categorical values present; nonzero margins; any expected count<5 withholds asymptotic p.
- Independent reference: scipy.stats.chi2_contingency(correction=False), fresh dense/sparse tables.
- Interpretation/limits: No silent category merging or substituted exact method.
- Status: pass for supported outputs; typed unavailable/rejection guards retained.

### Confidence intervals

- Formula/implementation: Supported mean/difference and regression parameter intervals use t; Pearson uses approximate Fisher-z.
- Assumptions and inclusion: Inclusion and assumptions follow the named method; no interval is manufactured for unsupported/degenerate input.
- Independent reference: SciPy t interval, Welch/paired confidence_interval, regression and Pearson endpoints.
- Interpretation/limits: No universal CI, Spearman CI, ANOVA pairwise result or causal effect is claimed.
- Status: pass for supported outputs; typed unavailable/rejection guards retained.

## Chart and profiling contract

The original eight-row hand fixture has two missing cells and three identical full rows: duplicate excess 2. Raw records remain unchanged.

| Transformation | Hand expectation                                    | Actual                                          |
| -------------- | --------------------------------------------------- | ----------------------------------------------- |
| Scatter        | 6 complete selected pairs from 8 source rows        | Pass                                            |
| Histogram      | Bins [2,4),[4,6),[6,8),[8,10], counts 1,4,1,1       | Pass                                            |
| Mean bar       | A n=4,mean3.5; B n=3,mean20/3                       | Pass, one floating-point unit below literal20/3 |
| Box            | Numeric n=7,Q1=4,Q3=5; flags 2 and 10               | Pass; source retained                           |
| Line           | UTC daily Y means Dec1=6.5,Dec3=3, missing Dec2 gap | Pass                                            |
| Heatmap        | Cross-variable pairwise n=6                         | Pass; no universal listwise n assumed           |

Mixed literal NA stays mixed: explicit numeric inspection finds 2 valid/1 missing/1 invalid. Empty/singleton/constant/perfect, malformed selection, unsupported magnitude, insufficient/degenerate pairing and sparse-table guards pass. Existing unit/browser tests cover additional rule, criterion, workload and lifecycle boundaries. The unchanged 30 rules/24 criteria are not validity certificates.

## Every new scalar

Finite actual values must meet absolute error<=1e-11 OR relative error<=2e-8. Historical tail cases retain their own documented 1e-14 floor and relative policy. These limits accommodate numerical arithmetic, not measurement error or scientific bias.

| Case                     | Field      | Expected                | Actual                  | Absolute error | Status |
| ------------------------ | ---------- | ----------------------- | ----------------------- | -------------- | ------ |
| worked-descriptive       | mean       | 4                       | 4                       | 0              | Pass   |
| worked-descriptive       | median     | 4                       | 4                       | 0              | Pass   |
| worked-descriptive       | variance   | 2.666666666666667       | 2.666666666666667       | 0              | Pass   |
| worked-descriptive       | sd         | 1.632993161855452       | 1.632993161855452       | 0              | Pass   |
| worked-descriptive       | q1         | 3.5                     | 3.5                     | 0              | Pass   |
| worked-descriptive       | q3         | 4.5                     | 4.5                     | 0              | Pass   |
| worked-mean-ci           | lower      | 1.401543472749325       | 1.401543472749779       | 4.53e-13       | Pass   |
| worked-mean-ci           | upper      | 6.598456527250675       | 6.598456527250221       | 4.54e-13       | Pass   |
| constant-summary         | mean       | 7                       | 7                       | 0              | Pass   |
| constant-summary         | median     | 7                       | 7                       | 0              | Pass   |
| constant-summary         | variance   | 0                       | 0                       | 0              | Pass   |
| constant-summary         | sd         | 0                       | 0                       | 0              | Pass   |
| constant-summary         | q1         | 7                       | 7                       | 0              | Pass   |
| constant-summary         | q3         | 7                       | 7                       | 0              | Pass   |
| offset-summary           | mean       | 1000000005.666667       | 1000000005.666667       | 0              | Pass   |
| offset-summary           | median     | 1000000004              | 1000000004              | 0              | Pass   |
| offset-summary           | variance   | 35.86666666666667       | 35.86666666666665       | 1.42e-14       | Pass   |
| offset-summary           | sd         | 5.988878581726855       | 5.988878581726854       | 8.88e-16       | Pass   |
| offset-summary           | q1         | 1000000001.5            | 1000000001.5            | 0              | Pass   |
| offset-summary           | q3         | 1000000008              | 1000000008              | 0              | Pass   |
| twenty-thousand-summary  | mean       | 10000.5                 | 10000.5                 | 0              | Pass   |
| twenty-thousand-summary  | median     | 10000.5                 | 10000.5                 | 0              | Pass   |
| twenty-thousand-summary  | variance   | 33335000                | 33334999.99999999       | 7.45e-09       | Pass   |
| twenty-thousand-summary  | sd         | 5773.647027659381       | 5773.64702765938        | 9.09e-13       | Pass   |
| twenty-thousand-summary  | q1         | 5000.75                 | 5000.75                 | 0              | Pass   |
| twenty-thousand-summary  | q3         | 15000.25                | 15000.25                | 0              | Pass   |
| shade-pearson            | r          | -0.9429080709444058     | -0.9429080709444059     | 1.11e-16       | Pass   |
| shade-pearson            | p          | 0.004796187305736293    | 0.004796187305736292    | 8.67e-19       | Pass   |
| shade-pearson            | lower      | -0.993905415010667      | -0.993905415010667      | 0              | Pass   |
| shade-pearson            | upper      | -0.5594645578145252     | -0.5594645578145259     | 6.66e-16       | Pass   |
| shade-regression         | slope      | -1.314285714285714      | -1.314285714285714      | 0              | Pass   |
| shade-regression         | intercept  | 32.28571428571428       | 32.28571428571428       | 0              | Pass   |
| shade-regression         | r2         | 0.8890756302521009      | 0.8890756302521008      | 1.11e-16       | Pass   |
| shade-regression         | p          | 0.004796187305736253    | 0.004796187305736277    | 2.43e-17       | Pass   |
| shade-regression         | slopeSE    | 0.2321153829895988      | 0.2321153829895989      | 8.33e-17       | Pass   |
| shade-regression         | lower      | -1.958741333228298      | -1.958741333228298      | 4.44e-16       | Pass   |
| shade-regression         | upper      | -0.6698300953431303     | -0.669830095343131      | 6.66e-16       | Pass   |
| extreme-reciprocal-units | slope      | -1.314285714285714e+160 | -1.314285714285715e+160 | 3.12e+144      | Pass   |
| extreme-reciprocal-units | intercept  | 3.228571428571428e+81   | 3.228571428571428e+81   | 0              | Pass   |
| extreme-reciprocal-units | r2         | 0.8890756302521009      | 0.8890756302521008      | 1.11e-16       | Pass   |
| extreme-reciprocal-units | p          | 0.004796187305736253    | 0.004796187305736267    | 1.47e-17       | Pass   |
| extreme-reciprocal-units | slopeSE    | 2.321153829895988e+159  | 2.321153829895988e+159  | 7.8e+143       | Pass   |
| extreme-reciprocal-units | lower      | -1.958741333228298e+160 | -1.958741333228298e+160 | 3.12e+144      | Pass   |
| extreme-reciprocal-units | upper      | -6.698300953431303e+159 | -6.698300953431313e+159 | 9.37e+144      | Pass   |
| fresh-tied-exact         | rho        | 0.818181818181818       | 0.818181818181818       | 0              | Pass   |
| fresh-tied-exact         | p          | 0.1                     | 0.1                     | 0              | Pass   |
| fresh-tied-large         | rho        | 0.0001390093451530918   | 0.0001390093451530904   | 1.38e-18       | Pass   |
| unequal-groups           | difference | -1.733333333333334      | -1.733333333333333      | 6.66e-16       | Pass   |
| unequal-groups           | t          | -0.9259179407344916     | -0.9259179407344913     | 3.33e-16       | Pass   |
| unequal-groups           | df         | 5.836734574134455       | 5.836734574134456       | 8.88e-16       | Pass   |
| unequal-groups           | p          | 0.3911659642771024      | 0.3911659642771022      | 2.78e-16       | Pass   |
| unequal-groups           | lower      | -6.345230981223166      | -6.345230981223162      | 3.55e-15       | Pass   |
| unequal-groups           | upper      | 2.878564314556498       | 2.878564314556495       | 2.22e-15       | Pass   |
| constant-versus-variable | difference | -3.4                    | -3.4                    | 4.44e-16       | Pass   |
| constant-versus-variable | t          | -2.3688922485915        | -2.3688922485915        | 0              | Pass   |
| constant-versus-variable | df         | 4                       | 4                       | 0              | Pass   |
| constant-versus-variable | p          | 0.07691369672709504     | 0.07691369672709526     | 2.22e-16       | Pass   |
| constant-versus-variable | lower      | -7.384948392348921      | -7.384948392348914      | 7.11e-15       | Pass   |
| constant-versus-variable | upper      | 0.5849483923489198      | 0.5849483923489145      | 5.33e-15       | Pass   |
| worked-paired            | difference | -1.6                    | -1.6                    | 4.44e-16       | Pass   |
| worked-paired            | t          | -4                      | -4.000000000000001      | 8.88e-16       | Pass   |
| worked-paired            | df         | 4                       | 4                       | 0              | Pass   |
| worked-paired            | p          | 0.01613008990009254     | 0.01613008990009255     | 1.04e-17       | Pass   |
| worked-paired            | lower      | -2.71057804207912       | -2.710578042079118      | 1.78e-15       | Pass   |
| worked-paired            | upper      | -0.4894219579208805     | -0.4894219579208821     | 1.55e-15       | Pass   |
| worked-paired            | dz         | -1.788854381999832      | -1.788854381999832      | 0              | Pass   |
| unequal-three-groups     | f          | 3.707989764003412       | 3.707989764003412       | 0              | Pass   |
| unequal-three-groups     | p          | 0.06689454193575865     | 0.06689454193575872     | 6.94e-17       | Pass   |
| unequal-three-groups     | ssBetween  | 48.3                    | 48.3                    | 0              | Pass   |
| unequal-three-groups     | ssWithin   | 58.61666666666667       | 58.61666666666667       | 7.11e-15       | Pass   |
| unequal-three-groups     | eta2       | 0.4517537022603273      | 0.4517537022603273      | 5.55e-17       | Pass   |
| dense-two-by-two         | stat       | 4.285714285714286       | 4.285714285714286       | 0              | Pass   |
| dense-two-by-two         | df         | 1                       | 1                       | 0              | Pass   |
| dense-two-by-two         | v          | 0.2672612419124244      | 0.2672612419124244      | 0              | Pass   |
| dense-two-by-two         | p          | 0.03843393023678176     | 0.03843393023678084     | 9.23e-16       | Pass   |
| sparse-withhold          | stat       | 3                       | 3                       | 0              | Pass   |
| sparse-withhold          | df         | 1                       | 1                       | 0              | Pass   |
| sparse-withhold          | v          | 1                       | 1                       | 0              | Pass   |

## Reproduction and investigated discrepancies

Run `python3 scripts/phase10-statistical-reference.py work/phase-10/recheck`, compare parsed fixture JSON, then `INSIGHTLAB_PHASE10_EVIDENCE=1 npm run test:unit`. Create ignored work/audit before using `INSIGHTLAB_AUDIT_EVIDENCE=1` for the original scalar evidence. Python packages are independent reference tools, not product/runtime services.

SciPy reports precision loss on the deliberately constant-group comparison; the warning is retained and the constant-plus-variable result is checked. Initial new test authoring miscounted three identical rows as one duplicate excess and mislabeled a mixed column categorical; those expectations were corrected against the original fixture/contract. Strict 20/3 equality differed by one rounding unit and now uses the declared numerical tolerance. No old assertion or computation was weakened or changed.

Reviewed 2026-12-18: [NumPy SD](https://numpy.org/doc/2.0/reference/generated/numpy.std.html), [quantiles](https://numpy.org/doc/2.0/reference/generated/numpy.quantile.html), [Welch](https://docs.scipy.org/doc/scipy-1.13.1/reference/generated/scipy.stats.ttest_ind.html), [chi-square correction](https://docs.scipy.org/doc/scipy-1.13.1/reference/generated/scipy.stats.chi2_contingency.html). Source conventions are described here; all expected numbers come from independent execution.

Qualified expert review, real-data assumptions, practical importance and educational effectiveness remain open. No student records, classroom study, deployment or endorsement was added.
