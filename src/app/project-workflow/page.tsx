import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro, Notice } from "@/components/ui/primitives";
import { VerificationNav } from "@/components/education/verification-nav";
export const metadata: Metadata = { title: "A Student Research Workflow" };
const stages = [
  {
    title: "Define a question",
    text: "In the six fictional sites, how are shade hours associated with surface temperature? Identify the site as the unit, hours and °C as the units, and association as the scope. Do not substitute a causal question.",
    href: "/evidence-checker",
    link: "Record the question",
  },
  {
    title: "Find and document a source",
    text: "For practice, download the original six-row shade CSV. For a real project, seek a permitted public source, codebook and collection explanation. Check permission and provenance before importing. InsightLab does not find or verify sources for you.",
    href: "/verification/shade.csv",
    link: "Download fictional shade data",
  },
  {
    title: "Inspect the dataset",
    text: "Load it in Dataset Doctor. Check six rows, three columns, units, missingness and duplicate counts. Ask what each row means and whether sites could influence one another. Do not automatically remove values flagged for investigation.",
    href: "/dataset-doctor",
    link: "Open Dataset Doctor",
  },
  {
    title: "Explore a relationship",
    text: "Choose a scatterplot with shade_hours on X and temperature_c on Y. Compare the points with the complete numerical table and read the inclusion counts. Changing the chart must not alter source observations.",
    href: "/visualization-studio",
    link: "Open Visualization Studio",
  },
  {
    title: "Choose a defensible method",
    text: "Pearson describes the linear association; simple regression describes a fitted line. Inspect the pattern and residuals. Keep conclusions descriptive unless independence and model assumptions can be justified. An interface confirmation is not evidence that an assumption holds.",
    href: "/statistics-lab",
    link: "Open Statistics Lab",
  },
  {
    title: "Investigate an alternative explanation",
    text: "Try the confounding or sampling lesson using its invented model. Discuss site selection, other influences on temperature and missing measurements. Those simulations stay separate and cannot become empirical evidence for the shade sample.",
    href: "/bias-explorer#experiment-confounding",
    link: "Explore confounding",
  },
  {
    title: "Evaluate a scoped claim",
    text: "Bind the exact analysis/chart revision to a sample-only claim: these fictional observations show a negative association. Record design and source assertions honestly. Investigate rule findings; an all-clear count is not a validity certificate.",
    href: "/evidence-checker",
    link: "Open Evidence Checker",
  },
  {
    title: "Review what is still missing",
    text: "Link the current question and outputs in Research Readiness. Review source, methods, bias and communication gaps. Write your own decisions and reflection; the activity count is not a grade or official rubric score.",
    href: "/research-readiness",
    link: "Open Research Readiness",
  },
  {
    title: "Reproduce the calculation",
    text: "Compare Pearson r ≈ −0.942908071 and regression slope ≈ −1.314285714 °C/hour with the worked guide, spreadsheet or independent Python/R calculation. Match rows, units, method and settings before treating a mismatch as an error.",
    href: "/verify#shade",
    link: "Verify the shade result",
  },
  {
    title: "Communicate evidence and limits",
    text: "Show the question, fictional data provenance, graph, method, effect/uncertainty where supported, verification and unresolved assumptions. Describe a constructed association, not real-world cooling or a causal effect. Export before leaving and review downloads for private text.",
    href: "/research-readiness",
    link: "Prepare your own presentation",
  },
];
export default function WorkflowPage() {
  return (
    <article className="shell reading-page wide-reading">
      <PageIntro
        eyebrow="FROM QUESTION TO EXPLANATION"
        title="A student research workflow"
      >
        <p>
          A small synthetic project shows where each workspace fits, including an
          independent check.
        </p>
      </PageIntro>
      <VerificationNav />
      <Notice title="Illustrative workflow, not official DataJam requirements">
        InsightLab is independent and not affiliated with or endorsed by The DataJam.
        Check the organizer’s current guidance with your teacher. Directory, newsletter,
        video and Data Playground opportunities are unconfirmed.
      </Notice>
      <div className="prose">
        <ol className="verification-steps">
          {stages.map((s) => (
            <li key={s.title}>
              <h2>{s.title}</h2>
              <p>{s.text}</p>
              <p>
                {s.href.startsWith("/verification/") ? (
                  <a href={s.href} download>
                    {s.link}
                  </a>
                ) : (
                  <Link href={s.href}>{s.link}</Link>
                )}
              </p>
            </li>
          ))}
        </ol>
        <p>
          This is a teaching example, not completed student research or evidence of
          educational effectiveness. Do not enter identifiable student data. The isolated
          Readiness demonstration is a different 36-observation project; your uploaded
          six-row project stays separate.
        </p>
      </div>
    </article>
  );
}
