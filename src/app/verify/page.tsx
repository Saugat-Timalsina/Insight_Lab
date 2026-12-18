import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/ui/primitives";
import { VerificationNav } from "@/components/education/verification-nav";
import data from "@/content/verification-examples.json";
export const metadata: Metadata = { title: "Verify Your Results" };
const [measurements, shade, paired] = data.examples;
function n(value: number | undefined) {
  if (value === undefined) throw new Error("Verification example is incomplete");
  return new Intl.NumberFormat("en-US", { maximumSignificantDigits: 9 }).format(value);
}
function Dataset({ example }: { example: (typeof data.examples)[number] }) {
  return (
    <>
      <p>
        <a href={`/verification/${example.id}.csv`} download>
          Download the original synthetic CSV
        </a>
        . All observations are invented; none describe real people or a real study.
      </p>
      <div
        className="table-scroll"
        role="region"
        aria-label={`${example.title} data`}
        tabIndex={0}
      >
        <table>
          <caption>{example.title}: complete source data</caption>
          <thead>
            <tr>
              {example.columns.map((c) => (
                <th key={c} scope="col">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {example.rows.map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) =>
                  j === 0 ? (
                    <th key={j} scope="row">
                      {cell}
                    </th>
                  ) : (
                    <td key={j}>{cell}</td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
export default function VerifyPage() {
  return (
    <article className="shell reading-page wide-reading">
      <PageIntro eyebrow="MAKE THE CALCULATION CHECKABLE" title="Verify your results">
        <p>
          Use these tiny fictional datasets to compare InsightLab with your own
          calculation.
        </p>
      </PageIntro>
      <VerificationNav />
      <div className="prose">
        <p>
          Start with the same rows, units and settings. Load a CSV in{" "}
          <Link href="/dataset-doctor">Dataset Doctor</Link>, inspect its counts, then use{" "}
          <Link href="/statistics-lab">Statistics Lab</Link>. These examples have no
          missing entries or exact duplicate rows. Every result below is independently
          generated with NumPy/SciPy and checked against the application in the candidate
          tests.
        </p>
        <nav className="verification-nav" aria-label="Worked examples">
          <a href="#measurements">Mean, spread and quartiles</a>
          <a href="#shade">Correlation and regression</a>
          <a href="#paired">Paired comparison</a>
          <a href="#before-sharing">Before sharing</a>
        </nav>
        <section id="measurements" className="verification-example">
          <h2>1. Describe four measurements</h2>
          <p>
            <strong>Question:</strong> what is the center and spread of the values 2, 4, 4
            and 6? Select Descriptive statistics and X = value.
          </p>
          <Dataset example={measurements!} />
          <p>
            <strong>InsightLab / independent result:</strong> n = 4, mean ={" "}
            {n(measurements!.expected.mean)}, median = {n(measurements!.expected.median)},
            sample variance = {n(measurements!.expected.variance)}, sample SD ={" "}
            {n(measurements!.expected.sd)}. Type 7 Q1 = {n(measurements!.expected.q1)}, Q3
            = {n(measurements!.expected.q3)} and IQR = 1.
          </p>
          <p>
            <strong>By hand:</strong> the sum is 16, so the mean is 16/4 = 4. Squared
            deviations sum to 8. Sample variance divides by n − 1: 8/3. The sample SD is
            √(8/3). Type 7 interpolates at index (n − 1)p in the sorted values; Q1 is 2 +
            0.75(4 − 2) = 3.5.
          </p>
          <details className="disclosure">
            <summary>Reproduce in Excel, Google Sheets, Python or R</summary>
            <p>
              With the CSV header in row 1 and values in B2:B5, Excel and Google Sheets
              use:
            </p>
            <pre>
              <code>{`=AVERAGE(B2:B5)
=MEDIAN(B2:B5)
=VAR.S(B2:B5)
=STDEV.S(B2:B5)
=PERCENTILE.INC(B2:B5,0.25)
=PERCENTILE.INC(B2:B5,0.75)`}</code>
            </pre>
            <p>
              In Google Sheets, use <code>PERCENTILE(B2:B5,0.25)</code> and{" "}
              <code>PERCENTILE(B2:B5,0.75)</code> if the explicit INC alias is
              unavailable.
            </p>
            <pre>
              <code>{`import numpy as np
x = np.array([2., 4., 4., 6.])
print(x.mean(), np.median(x), x.var(ddof=1), x.std(ddof=1))
print(np.quantile(x, [.25, .75], method="linear"))`}</code>
            </pre>
            <pre>
              <code>{`x <- c(2, 4, 4, 6)
c(mean(x), median(x), var(x), sd(x))
quantile(x, c(.25, .75), type=7)`}</code>
            </pre>
          </details>
          <p>
            <strong>What it means:</strong> these four invented values have the stated
            center and spread. This does not establish what a wider population looks like.
            Population SD divides by n and is √2 ≈ 1.41421356; that is a different
            estimand, not a software discrepancy.
          </p>
        </section>
        <section id="shade" className="verification-example">
          <h2>2. Explore shade and temperature</h2>
          <p>
            <strong>Question:</strong> how are shade hours and surface temperature
            associated across six fictional sites? Select Pearson correlation, X =
            shade_hours and Y = temperature_c. For a line, select Simple linear regression
            with the same X and Y.
          </p>
          <Dataset example={shade!} />
          <p>
            <strong>InsightLab / independent result:</strong> Pearson r ={" "}
            {n(shade!.expected.r)}. Regression slope = {n(shade!.regression?.slope)} °C
            per shade hour; intercept = {n(shade!.regression?.intercept)} °C; R² ={" "}
            {n(shade!.regression?.r2)}.
          </p>
          <p>
            <strong>By hand:</strong> subtract each variable’s mean. Divide the sum of
            cross-products by the square root of the two sums of squared deviations for r.
            The slope is the cross-product sum divided by the X squared-deviation sum. The
            intercept is mean(Y) − slope × mean(X).
          </p>
          <details className="disclosure">
            <summary>Spreadsheet formulas, Python, R and conditional inference</summary>
            <pre>
              <code>{`=CORREL(B2:B7,C2:C7)
=SLOPE(C2:C7,B2:B7)
=INTERCEPT(C2:C7,B2:B7)
=RSQ(C2:C7,B2:B7)`}</code>
            </pre>
            <pre>
              <code>{`from scipy import stats
x = [0, 1, 2, 3, 4, 5]
y = [32, 31, 29, 30, 27, 25]
print(stats.pearsonr(x, y))
print(stats.linregress(x, y))`}</code>
            </pre>
            <pre>
              <code>{`x <- 0:5; y <- c(32,31,29,30,27,25)
cor(x,y,method="pearson")
coef(lm(y ~ x))`}</code>
            </pre>
            <p>
              Under the explicitly justified model assumptions, the two-sided Pearson
              p-value is {n(shade!.expected.p)} and its approximate 95% Fisher-z interval
              is [{n(shade!.expected.lower)}, {n(shade!.expected.upper)}]. Inference
              requires independent paired observations and an appropriate
              distribution/model; regression additionally needs a defensible linear error
              model. Do not confirm those assumptions just to obtain a p-value. The toy
              data do not demonstrate them.
            </p>
          </details>
          <p>
            <strong>What it means:</strong> larger shade values accompany lower
            temperatures in this constructed sample. The invented association cannot show
            that adding shade causes cooling, represent real sites or justify
            extrapolation beyond these values. The intercept is the fitted temperature at
            zero shade hours, not a general physical constant.
          </p>
        </section>
        <section id="paired" className="verification-example">
          <h2>3. Compare matched measurements</h2>
          <p>
            <strong>Question:</strong> what is the average before-minus-after difference
            for five fictional units? Select Paired t-test, X = before, Y = after, Unique
            unit ID for pairing = unit. Retain the same pairing and subtraction order.
          </p>
          <Dataset example={paired!} />
          <p>
            <strong>InsightLab / independent result:</strong> differences −1, −1, −2, −1,
            −3; mean difference = {n(paired!.expected.difference)}, t ={" "}
            {n(paired!.expected.t)}, df = {n(paired!.expected.df)}, two-sided p ={" "}
            {n(paired!.expected.p)} and 95% CI = [{n(paired!.expected.lower)},{" "}
            {n(paired!.expected.upper)}]. Paired standardized effect dz ={" "}
            {n(paired!.expected.dz)}.
          </p>
          <p>
            <strong>By hand:</strong> SD of the differences is √0.8. The standard error is
            √0.8/√5 = 0.4, so t = −1.6/0.4 = −4. The interval uses the Student-t critical
            value with 4 degrees of freedom.
          </p>
          <details className="disclosure">
            <summary>Reproduce the paired result</summary>
            <p>
              In Excel or Google Sheets, enter <code>=B2-C2</code> in D2 and fill through
              D6. Then calculate <code>=AVERAGE(D2:D6)</code>,{" "}
              <code>=STDEV.S(D2:D6)</code> and <code>=T.TEST(B2:B6,C2:C6,2,1)</code>. The
              last arguments request two-sided paired testing.
            </p>
            <pre>
              <code>{`from scipy import stats
before = [2,4,5,7,8]; after = [3,5,7,8,11]
r = stats.ttest_rel(before, after)
print(r, r.confidence_interval(confidence_level=.95))`}</code>
            </pre>
            <pre>
              <code>{`t.test(c(2,4,5,7,8), c(3,5,7,8,11), paired=TRUE)`}</code>
            </pre>
          </details>
          <p>
            <strong>What it means:</strong> after values exceed before values by an
            average of 1.6 in this toy sample. Inference is conditional on correct
            matching, independent units and an appropriate model for differences. Five
            invented pairs cannot establish an intervention effect or practical
            importance.
          </p>
        </section>
        <section id="before-sharing" className="verification-example">
          <h2>Before sharing a result</h2>
          <ul>
            <li>
              <strong>Match inclusion:</strong> empty/whitespace cells count as missing;
              literal NA is not silently converted. Analysis uses eligible values or
              complete selected pairs, not every source row. Check missing/invalid/group
              exclusions. Exact duplicates remain until a justified source decision; flags
              do not delete data.
            </li>
            <li>
              <strong>Match conventions:</strong> sample versus population SD, Type 7
              versus other quartiles, paired versus independent tests, group order and
              chi-square correction. Tiny differences may come from rounding,
              floating-point arithmetic or an approximation. A different method is not a
              rounding error.
            </li>
            <li>
              <strong>Inspect significance:</strong> a p-value is not a hypothesis
              probability. An interval or effect size does not decide practical
              importance. Look at units, uncertainty, study design and relevant
              consequences.
            </li>
            <li>
              <strong>Check availability:</strong> constant inputs, too few pairs, sparse
              expected counts and unsupported designs can withhold inference. Do not
              replace “unavailable” with zero or switch methods to force significance.
            </li>
            <li>
              <strong>Verify simulations separately:</strong> replay the same
              seed/model/settings, compare the numerical table and change one input at a
              time. Bias lessons are conceptual models, not observations from your
              uploaded dataset.
            </li>
            <li>
              <strong>Keep provenance:</strong> record the original file, settings,
              exclusions, release and result revision. Downloads can contain private
              labels and text. Cross-check discrepancies before drawing conclusions.
            </li>
          </ul>
          <p>
            Independent references:{" "}
            <a href="https://numpy.org/doc/2.0/reference/generated/numpy.std.html">
              NumPy SD
            </a>
            ,{" "}
            <a href="https://numpy.org/doc/2.0/reference/generated/numpy.quantile.html">
              quartile conventions
            </a>{" "}
            and{" "}
            <a href="https://docs.scipy.org/doc/scipy-1.13.1/reference/stats.html">
              SciPy statistics
            </a>
            .{" "}
            <Link href="/testing">
              Check the test scope and report an unexpected result
            </Link>
            .
          </p>
        </section>
      </div>
    </article>
  );
}
