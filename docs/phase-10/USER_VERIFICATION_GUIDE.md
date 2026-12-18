# Verify your results: student and teacher guide

2026-12-18. This resource is implemented at the local candidate route `/verify`, linked from every workspace, Documentation, the header/mobile menu and footer. The currently deployed beta does not receive these changes until separately authorized.

Match original rows, units, inclusion, method, confidence level and conventions before comparing software. All three original CSVs are fictional; they have no missing cells or exact duplicate rows. Independent Python generation imports no application code. Nine selected values are also checked through the actual CSV -> profile -> analysis pipeline; all supported inference checks use explicit teaching design assertions, not claims those assumptions were established.

## Describe four fictional measurements

[Original CSV](../../public/verification/measurements.csv)

| unit | value |
| ---- | ----- |
| u1   | 2     |
| u2   | 4     |
| u3   | 4     |
| u4   | 6     |

| Checked output | Independent result | Actual pipeline result |
| -------------- | ------------------ | ---------------------- |
| mean           | 4                  | 4                      |
| median         | 4                  | 4                      |
| sd             | 1.63299316186      | 1.63299316186          |

Question: what is the center/spread of values 2,4,4,6? In Statistics Lab choose Descriptive statistics, X=value. Mean=16/4=4, median=4. Squared deviations sum to 8; sample variance=8/3 and sample SD=sqrt(8/3)=1.632993161855452. Type7 Q1=3.5,Q3=4.5,IQR=1. Population SD divides by 4 and equals sqrt(2)=1.4142135623730951: a different estimand, not disagreement.

Excel/Google Sheets, values B2:B5: `=AVERAGE(B2:B5)`, `=MEDIAN(B2:B5)`, `=VAR.S(B2:B5)`, `=STDEV.S(B2:B5)`. Excel quartiles: `=PERCENTILE.INC(B2:B5,0.25)` and 0.75; Google Sheets can use `=PERCENTILE(B2:B5,0.25)` and 0.75. Type7 uses sorted zero-based index(n-1)p; Q1=2+0.75*(4-2)=3.5.

```python
import numpy as np
x = np.array([2.,4.,4.,6.])
print(x.mean(), np.median(x), x.var(ddof=1), x.std(ddof=1))
print(np.quantile(x,[.25,.75],method="linear"))
```

```r
x <- c(2,4,4,6)
c(mean(x),median(x),var(x),sd(x))
quantile(x,c(.25,.75),type=7)
```

Justified: these four constructed observations have that center/spread. Not justified: wider-population properties, a cause or a valid sampling design. A different quartile definition can change Q1/Q3 without either implementation being broken.

## Explore a fictional shade–temperature association

[Original CSV](../../public/verification/shade.csv)

| site | shade_hours | temperature_c |
| ---- | ----------- | ------------- |
| s1   | 0           | 32            |
| s2   | 1           | 31            |
| s3   | 2           | 29            |
| s4   | 3           | 30            |
| s5   | 4           | 27            |
| s6   | 5           | 25            |

| Checked output | Independent result | Actual pipeline result |
| -------------- | ------------------ | ---------------------- |
| r              | -0.942908070944    | -0.942908070944        |

Question: how are shade hours associated with surface temperature across six fictional sites? Choose Pearson, X=shade_hours,Y=temperature_c; then regression with the same orientation. r=-0.9429080709444058; slope=-1.3142857142857143 degrees C/hour; intercept=32.285714285714285 degrees C; R2=0.8890756302521009. Each regression parameter is independently checked in the scalar report.

Hand method: center X/Y, compute Sxy,SSx,SSy; r=Sxy/sqrt(SSx*SSy), slope=Sxy/SSx, intercept=meanY-slope*meanX. Spreadsheet: `=CORREL(B2:B7,C2:C7)`, `=SLOPE(C2:C7,B2:B7)`, `=INTERCEPT(C2:C7,B2:B7)`, `=RSQ(C2:C7,B2:B7)`.

```python
from scipy import stats
x=[0,1,2,3,4,5]; y=[32,31,29,30,27,25]
print(stats.pearsonr(x,y)); print(stats.linregress(x,y))
```

```r
x <- 0:5; y <- c(32,31,29,30,27,25)
cor(x,y,method="pearson"); coef(lm(y~x))
```

Under explicitly justified independent-unit/distribution assumptions, Pearson's two-sided p=0.0047961873057362926 and approximate95% Fisher-z CI=[-0.993905415010667,-0.5594645578145252]. These invented values do not demonstrate those assumptions. Do not tick confirmations merely to obtain inference. Regression additionally needs a defensible linear/error/variance model.

Justified: a negative constructed sample association. Not justified: shade causes real-world cooling, generalization to actual sites, an intervention effect or extrapolation outside the observed range. Statistical significance alone does not decide practical importance; units and consequences matter.

## Compare five fictional before/after pairs

[Original CSV](../../public/verification/paired.csv)

| unit | before | after |
| ---- | ------ | ----- |
| u1   | 2      | 3     |
| u2   | 4      | 5     |
| u3   | 5      | 7     |
| u4   | 7      | 8     |
| u5   | 8      | 11    |

| Checked output | Independent result | Actual pipeline result |
| -------------- | ------------------ | ---------------------- |
| difference     | -1.6               | -1.6                   |
| t              | -4                 | -4                     |
| df             | 4                  | 4                      |
| p              | 0.0161300899001    | 0.0161300899001        |
| dz             | -1.788854382       | -1.788854382           |

Question: what is the mean within-unit before-minus-after difference? Select Paired t, X=before,Y=after and Unique unit ID for pairing=unit. Match one unique, nonmissing ID per source row. Differences=-1,-1,-2,-1,-3; mean=-1.6, sample SD=sqrt(0.8),SE=0.4,t=-4,df=4. Two-sided p=0.01613008990009254;95% CI=[-2.7105780420791197,-0.4894219579208805];dz=-1.788854381999832.

In Excel/Sheets enter `=B2-C2` into D2 and fill D2:D6. Use `=AVERAGE(D2:D6)`, `=STDEV.S(D2:D6)` and `=T.TEST(B2:B6,C2:C6,2,1)` for a two-sided paired test. The CI uses a Student-t critical value with 4 df, not a normal critical value.

```python
from scipy import stats
before=[2,4,5,7,8]; after=[3,5,7,8,11]
r=stats.ttest_rel(before,after)
print(r, r.confidence_interval(confidence_level=.95))
```

```r
t.test(c(2,4,5,7,8),c(3,5,7,8,11),paired=TRUE)
```

Justified: an average increase of 1.6 in the constructed pairs, with conditional model calculations. Not justified: an effective real intervention or a causal/generalizable finding. Correct matching, independent units and a suitable difference model are required; reversing X/Y reverses the sign.

## If results differ

Check unrounded exports, sample versus population SD, the quartile convention, group/subtraction order, complete-pair exclusions, missing/invalid values, Type7 interpolation, confidence level, inference procedure and correction settings. Tiny floating-point/rounding differences are possible; a different estimand or procedure is not a rounding discrepancy. Never replace unavailable inference with zero.

Empty/whitespace is missing; literal NA remains a source value and is invalid for an explicit numeric view. Descriptive and paired analyses can include different subsets. Read all included/excluded denominators. Outlier/duplicate flags never delete values. Check units, model assumptions, alternative explanations and practical significance before sharing.

[Testing scope](STATISTICAL_VERIFICATION_REPORT.md), [scientific evidence](evidence/statistical-comparisons.json), [source provenance](../../public/verification/README.md), [illustrative workflow](DATAJAM_STUDENT_WORKFLOW.md). Public issue reports should use a tiny synthetic reproduction, exact method/settings, release/commit, browser and independent expected calculation. Follow SECURITY.md for security issues; do not share real records, private text or credentials. Spreadsheet/R instructions were reviewed against documented conventions but those applications were not executed here; NumPy/SciPy and InsightLab comparisons were executed.

Primary spreadsheet/R references reviewed on 2026-12-18: [Google Sheets PERCENTILE](https://support.google.com/docs/answer/3094093?hl=en), [Excel PERCENTILE.INC](https://support.microsoft.com/en-us/excel/functions/percentile-inc-function), [R quantile types](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/quantile.html). These support the stated convention choices; no spreadsheet/R execution is claimed.
