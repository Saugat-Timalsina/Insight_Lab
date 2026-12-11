import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro, Notice } from "@/components/ui/primitives";
import { modules } from "@/content/modules";
export const metadata: Metadata = { title: "Documentation" };
export default function Docs() {
  return (
    <article className="shell reading-page wide-reading">
      <PageIntro eyebrow="THE PROJECT GUIDE" title="Start with understanding.">
        <p>
          What InsightLab is becoming, how the pieces connect, and what you can explore
          today.
        </p>
      </PageIntro>
      <Notice title="Six learning workspaces are available">
        <p>
          Upload a public CSV or load a synthetic example in Dataset Doctor. Explore
          missing values, duplicates, column profiles, distributions, and diagnostic
          questions. Use the same accepted dataset in Visualization Studio for six chart
          types, explicit exclusions and local image/data/methodology exports. Bias
          Explorer adds eight seeded synthetic experiments, with predictions, controls,
          numerical comparisons and reflection. Statistics Lab adds eight
          reference-validated methods, supported confidence intervals, study-design
          confirmations and local analysis exports. Evidence Checker adds structured claim
          checks, traceable evidence and local reports. Research Readiness adds a
          session-only project, 24 criteria across eight dimensions, a dependency-ordered
          action plan, journal, presentation prompts and local reports/manifest.
        </p>
      </Notice>
      <div className="prose">
        <h2>The connected research workflow</h2>
        <ol>
          <li>
            <strong>Inspect:</strong> choose a public or synthetic dataset and investigate
            its quality.
          </li>
          <li>
            <strong>Explore:</strong> select variables and charts, then consider
            alternative explanations.
          </li>
          <li>
            <strong>Analyze and evaluate:</strong> apply a supported Statistics Lab
            method, confirm the structured claim in Evidence Checker and evaluate its
            actual revision.
          </li>
          <li>
            <strong>Review:</strong> open{" "}
            <Link href="/research-readiness">Research Readiness</Link>, explicitly link
            the question and selected output revisions, investigate unresolved findings,
            record decisions, prepare your own responses and export a local report. The
            isolated synthetic project demonstrates this full workflow.
          </li>
        </ol>
        <h2 id="development">Development status</h2>
        <div className="table-scroll">
          <table>
            <caption>Module development status</caption>
            <thead>
              <tr>
                <th scope="col">Module</th>
                <th scope="col">Implementation status</th>
              </tr>
            </thead>
            <tbody>
              {modules.map((m) => (
                <tr key={m.slug}>
                  <th scope="row">
                    <Link href={"/" + m.slug}>{m.name}</Link>
                  </th>
                  <td>{m.status === "available" ? "Available" : m.phase}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h2>Questions worth asking</h2>
        <details className="disclosure">
          <summary>Does a missing value mean I should delete the row?</summary>
          <p>
            No. A missing value is a reason to investigate how the data was collected.
            Removing records can change which people or events are represented. InsightLab
            preserves original values and explain analytical exclusions.
          </p>
        </details>
        <details className="disclosure">
          <summary>Does correlation show that one variable causes another?</summary>
          <p>
            No. An association may have several explanations, including a common cause,
            selection, or chance. Study design and assumptions matter. A chart alone
            cannot settle a causal question.
          </p>
        </details>
        <details className="disclosure">
          <summary>Will a readiness report be an official grade?</summary>
          <p>
            No. It records your self-assessment and explain possible next steps. It does
            not certify scientific validity or provide an official DataJam score.
          </p>
        </details>
        <h2>Readiness boundaries</h2>
        <p>
          The eight dimensions are question/objectives, dataset quality/provenance,
          exploration/visualization, methodology, evidence/interpretation,
          bias/ethics/limits, reproducibility/documentation and communication. Review
          progress is an activity count, never a validity score. Existing Evidence Checker
          findings remain unresolved after a student review. Refresh or closing the tab
          loses all session information; export before leaving. Reports omit raw datasets,
          individual row indices and uploaded filenames, but your text and aggregate
          summaries can still be private.
        </p>
        <p>
          Original criteria draw on general research guidance. The documented public
          DataJam sources were accessed December 8, 2026 and reviewed for Phase 7 on
          December 10. They include older 2026 high-school and 2025–26 community-college
          guidebooks while live pages reference 2026–27 and have conflicting deadline
          labels. No governing current rubric has been verified. InsightLab is independent
          and offers no official score or certification.
        </p>
        <h2>For developers and educators</h2>
        <p>
          The local repository includes requirements, research sources, architecture,
          statistical definitions, privacy boundaries, testing plans, and a development
          log in its docs directory. The platform is an independent portfolio project and
          remains under active development.
        </p>
        <p>
          Start the local development site with <code>npm run dev</code> from the project
          folder. Full setup and verification commands are in the repository README.
        </p>
      </div>
    </article>
  );
}
