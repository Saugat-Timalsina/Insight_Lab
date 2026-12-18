import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/ui/primitives";
import { VerificationNav } from "@/components/education/verification-nav";
import record from "@/content/verification-record.json";
export const metadata: Metadata = { title: "Testing and Verification" };
const source =
  "https://github.com/Saugat-Timalsina/Insight_Lab/blob/dd793cb48e26ff5fcb145bc4818395855f9172ce/";
export default function TestingPage() {
  return (
    <article className="shell reading-page wide-reading">
      <PageIntro eyebrow="CHECK THE EVIDENCE" title="Testing and verification">
        <p>
          What we checked, how you can repeat it, and what those checks cannot tell us.
        </p>
      </PageIntro>
      <VerificationNav />
      <div className="prose">
        <p>
          InsightLab is an independent, substantially AI-assisted portfolio project. Its
          calculations are deterministic. Tests can find mistakes; they cannot guarantee
          accuracy for every input or approve a research design.
        </p>
        <section className="verification-record" aria-labelledby="latest-verification">
          <h2 id="latest-verification">Latest recorded local verification</h2>
          <p>
            <time dateTime={record.date}>{record.date}</time> · {record.scope}.
          </p>
          <ul>
            <li>{record.unitPassed} unit tests passed.</li>
            <li>
              {record.numericComparisons} scalar values compared with independent
              references, within the recorded numerical tolerances.
            </li>
            <li>
              {record.browserPassed} browser tests passed; {record.browserSkipped}{" "}
              intentionally skipped fixture tests, reported separately.
            </li>
            <li>
              Engines exercised: {record.engines.join(", ")}. Automated WebKit is not a
              physical Safari or VoiceOver test.
            </li>
            <li>
              Type, lint, format, production build and documentation-link checks passed
              for this record.
            </li>
          </ul>
          <p>
            These results come from recorded local executions, not a GitHub Actions badge
            or a coverage percentage. The normal suite skips the opt-in technical fixture
            and tests that it is unavailable.
          </p>
        </section>
        <h2>Four different kinds of evidence</h2>
        <ol>
          <li>
            <strong>Engineering verification:</strong> tests exercise parsing, immutable
            source values, errors, cancellation, stale results, navigation, exports and
            accessible controls.
          </li>
          <li>
            <strong>Numerical validation:</strong> independent NumPy/SciPy and hand
            calculations are compared with the application using declared tolerances.
            Original reference data and generators are available for inspection.
          </li>
          <li>
            <strong>Expert statistical review:</strong> a qualified reviewer must evaluate
            the methods, wording and assumptions. {record.externalStatisticalReview}.
            General stakeholder feedback is not statistical sign-off.
          </li>
          <li>
            <strong>Educational effectiveness:</strong> whether learners understand or
            benefit requires a suitable study and permissions.{" "}
            {record.classroomEvaluation}; no learning gains or official endorsement are
            claimed.
          </li>
        </ol>
        <h2>Reproduce a calculation</h2>
        <p>
          Start with <Link href="/verify">three tiny worked examples</Link>. Match the
          exact observations, exclusions, measurement units, method, confidence level and
          convention. Compare values at more precision than the screen displays. Keep a
          local export of the applied settings.
        </p>
        <details className="disclosure">
          <summary>Developer commands and detailed evidence</summary>
          <p>Use the pinned Node/npm versions in the repository README, then run:</p>
          <pre>
            <code>{`npm ci
npm run typecheck
npm run lint
npm run format:check
npm run test:unit
npm run build
npm run test:e2e
node scripts/check-documentation-links.mjs`}</code>
          </pre>
          <p>
            Source evidence:{" "}
            <a href={source + "docs/audit/STATISTICAL_VALIDATION.md"}>
              independent numerical references
            </a>
            , <a href={source + "docs/audit/TEST_QUALITY_AUDIT.md"}>test scope</a>,{" "}
            <a href={source + "docs/audit/ACCESSIBILITY_AUDIT.md"}>
              accessibility limits
            </a>{" "}
            and <a href={source + "docs/STATISTICAL_METHODS.md"}>method definitions</a>.
            These links pin the published beta evidence; they do not claim Phase 10 has
            been published.
          </p>
          <p>
            The Phase 10 candidate also contains dated execution records, per-result
            comparisons and generators under <code>docs/phase-10/</code> and{" "}
            <code>scripts/</code>. Those changes require owner approval before appearing
            in the{" "}
            <a href="https://github.com/Saugat-Timalsina/Insight_Lab">
              public repository
            </a>
            .
          </p>
        </details>
        <h2>Privacy and security checks</h2>
        <p>
          Synthetic canaries test whether file content, filenames and learner text escape
          into requests, logs or browser storage. Tests cover inert untrusted text and
          formula-safe exports. File contents stay in browser memory; the host can still
          receive IP/request metadata when serving pages and assets.{" "}
          <Link href="/privacy">Read the privacy boundary</Link>.
        </p>
        <h2>Known limitations</h2>
        <p>
          Floating-point limits, small samples, unsupported inference and imperfect
          study-design assertions remain. Automated accessibility checks do not establish
          full conformance. Real-device/assistive-technology review, independent expert
          review and classroom evaluation remain open. Three automated engines do not
          cover every browser, device or extension.
        </p>
        <h2>Report an unexpected result</h2>
        <p>
          First reproduce it with a tiny synthetic dataset. Include the method, units,
          settings, browser, release/commit and an independent expected calculation. Use a{" "}
          <a href="https://github.com/Saugat-Timalsina/Insight_Lab/issues/new/choose">
            non-sensitive issue
          </a>{" "}
          for ordinary numerical/UX problems. Follow the{" "}
          <a href={source + "SECURITY.md"}>security policy</a> for privacy or security
          concerns. Do not post real student records, private exports, credentials or
          active exploits.
        </p>
      </div>
    </article>
  );
}
