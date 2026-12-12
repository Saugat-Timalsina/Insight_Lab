import type { Metadata } from "next";
import { PageIntro, ActionLink } from "@/components/ui/primitives";
export const metadata: Metadata = { title: "Our approach" };
export default function About() {
  return (
    <article className="shell reading-page">
      <PageIntro eyebrow="ABOUT INSIGHTLAB" title="A place to practice better research.">
        <p>
          Data skills matter. So does knowing when to question what the data seems to say.
        </p>
      </PageIntro>
      <div className="prose">
        <h2>The gap we’re working on</h2>
        <p>
          Knowing a statistical definition is different from using it responsibly.
          Students need practice choosing data, noticing limitations, making appropriate
          charts, and explaining how evidence supports a conclusion.
        </p>
        <p>
          InsightLab is being built for high school and community college students,
          undergraduate researchers, and the educators who guide them. It is an
          independent educational software project by <strong>Saugat Timalsina</strong>, a
          Computer Science undergraduate preparing for an AI engineering career.
        </p>
        <h2>Thinking stays with the learner</h2>
        <p>
          The six tools make data quality and analytical choices visible. They invite
          students to predict, investigate, and reflect. They do not generate research
          answers or automatically decide that a study is scientifically valid.
        </p>
        <h2>One connected learning journey</h2>
        <p>
          Dataset Doctor, Statistics Lab, Visualization Studio, Bias Explorer, Evidence
          Checker, and Research Readiness form the six-module vision. All six learning
          tools are available, including evidence-linked readiness reflection.
        </p>
        <h2>Built with care, in the open</h2>
        <p>
          InsightLab is an independent personal educational portfolio project developed
          with substantial AI assistance. The v0.1.0-beta source release uses Apache 2.0
          for original software, with separate documentation and synthetic-data terms.
          Academic submission requires explicit instructor permission for AI-assisted
          development.
        </p>
        <p>
          Public DataJam resources inspired the project, which was not commissioned by,
          affiliated with, or officially endorsed by The DataJam. Voluntary inclusion in
          an educational resource list would not imply endorsement. The project does not
          issue official grades, awards, or certifications.
        </p>
        <h2>Where things stand</h2>
        <p>
          Dataset Doctor now provides local CSV profiling, data previews, distributions,
          and explainable diagnostics. Visualization Studio adds six chart types, explicit
          methods, and local exports. Bias Explorer offers eight seeded synthetic
          experiments with explicit assumptions and numerical alternatives. Statistics Lab
          supports eight guided analyses, uncertainty estimates, diagnostics, and local
          result exports. Evidence Checker connects structured claims to scoped findings
          and evidence. Research Readiness adds a session-only project, explainable
          checklist, action plan, journal, presentation prompts and local report/manifest.
        </p>
        <ActionLink href="/docs">See the project guide</ActionLink>
      </div>
    </article>
  );
}
