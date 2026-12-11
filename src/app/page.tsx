import Link from "next/link";
import { ActionLink } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icon";
import { ResearchIllustration } from "@/components/education/research-illustration";
import { modules } from "@/content/modules";
export default function Home() {
  return (
    <>
      <section className="hero shell">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="tiny-line" />A LAB FOR RESEARCH THINKING
          </p>
          <h1>
            Good research
            <br />
            starts with
            <br />
            <span>better questions.</span>
          </h1>
          <p className="hero-lede">
            Understand your data. Challenge the patterns.
            <br className="desktop-break" /> Build conclusions you can stand behind.
          </p>
          <div className="actions">
            <ActionLink href="#lab">Explore the lab</ActionLink>
            <Link className="text-link" href="/about">
              Our approach <span aria-hidden="true">↗</span>
            </Link>
          </div>
          <p className="hero-note">
            <Icon name="shield" />
            Designed for learning. Built around privacy.
          </p>
        </div>
        <div className="hero-visual">
          <ResearchIllustration />
          <p className="visual-note">
            <span className="note-rule" />
            Notice the pattern. Then question it.
          </p>
        </div>
      </section>
      <section className="audience-strip">
        <div className="shell audience-inner">
          <span className="eyebrow">MADE FOR CURIOUS MINDS</span>
          <p>High school students</p>
          <span aria-hidden="true">/</span>
          <p>Community college students</p>
          <span aria-hidden="true">/</span>
          <p>Undergraduate researchers</p>
        </div>
      </section>
      <section className="section shell" id="lab" aria-labelledby="lab-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">THE INSIGHTLAB WORKSPACE</p>
            <h2 id="lab-title">Six ways to think more clearly.</h2>
          </div>
          <p>
            From your first look at a dataset to your final research story. A connected
            toolkit, built one thoughtful step at a time.
          </p>
        </div>
        <div className="release-note">
          <span className="status-dot" />
          <p>
            <strong>
              Dataset Doctor, Statistics Lab, Visualization Studio, Bias Explorer and
              Evidence Checker are available.
            </strong>{" "}
            Inspect data, explore charts, analyze results and trace structured claims
            locally. Research Readiness connects your project, evidence, review decisions
            and local report.
          </p>
          <Link href="/docs#development">
            View development status <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <div className="module-grid">
          {modules.map((m) => (
            <Link href={"/" + m.slug} className="module-card" key={m.slug}>
              <div className="module-top">
                <Icon name={m.icon} />
                <span className="mono">{m.number}</span>
              </div>
              <h3>{m.name}</h3>
              <p>{m.description}</p>
              <div className="module-bottom">
                <span>{m.status === "available" ? "Available" : "Future release"}</span>
                <Icon name="arrow" />
              </div>
            </Link>
          ))}
        </div>
      </section>
      <section className="approach-section">
        <div className="shell approach-grid">
          <div>
            <p className="eyebrow">MORE THAN AN ANSWER</p>
            <h2>
              Learn the reasoning
              <br />
              behind the result.
            </h2>
            <p>
              Real research is rarely a straight line. InsightLab is being built to help
              you slow down, investigate, and explain your choices.
            </p>
            <ActionLink href="/about" secondary>
              Meet the approach
            </ActionLink>
          </div>
          <ol className="steps">
            {[
              ["Inspect", "Understand what your dataset can—and cannot—tell you."],
              [
                "Explore",
                "Choose a view, look for patterns, and consider other explanations.",
              ],
              ["Reflect", "Connect your evidence to a claim. Be clear about the limits."],
            ].map(([title, body], i) => (
              <li key={title}>
                <span className="step-number mono">0{i + 1}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="section shell privacy-grid">
        <div className="privacy-mark">
          <Icon name="shield" />
        </div>
        <div>
          <p className="eyebrow">YOUR DATA. YOUR DEVICE.</p>
          <h2>Curiosity shouldn’t cost your privacy.</h2>
          <p>
            The available analysis tools process datasets in your browser. No student
            accounts, tracking, advertising, or AI-generated research answers.
          </p>
          <p className="muted">
            CSV profiling, statistical analysis, six-chart exploration and eight bias
            experiments are available.
          </p>
          <Link className="text-link" href="/privacy">
            Read the privacy approach <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>
      <section className="closing-section shell">
        <div>
          <p className="eyebrow">THINK CRITICALLY. ANALYZE CONFIDENTLY.</p>
          <h2>
            Your next discovery starts
            <br />
            with a question.
          </h2>
        </div>
        <ActionLink href="/docs">Explore the project guide</ActionLink>
      </section>
    </>
  );
}
