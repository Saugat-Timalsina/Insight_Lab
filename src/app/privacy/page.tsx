import type { Metadata } from "next";
import { PageIntro, Notice } from "@/components/ui/primitives";
export const metadata: Metadata = { title: "Privacy" };
export default function Privacy() {
  return (
    <article className="shell reading-page">
      <PageIntro eyebrow="PRIVACY BY DESIGN" title="Keep the data close.">
        <p>A clear boundary: your research data should stay on your device.</p>
      </PageIntro>
      <Notice title="Dataset Doctor privacy">
        <p>
          Dataset Doctor processes CSVs locally in a browser worker. This site has no
          accounts, analytics, advertising, third-party fonts, or AI services.
        </p>
      </Notice>
      <div className="prose">
        <h2>How Dataset Doctor works</h2>
        <p>
          Datasets are processed in browser memory. File contents, filenames, and profiles
          are not sent to a server. There is no upload endpoint. The raw table stays in a
          worker; the interface requests bounded previews and column details.
        </p>
        <h2>Statistical analysis</h2>
        <p>
          Statistics Lab asks the accepted dataset worker for only selected
          numeric/category values, without reparsing. A separate local worker computes
          results, so cancellation preserves the dataset. Pair IDs are validated in the
          source worker; raw ID values are not sent to the analysis worker. Draft changes
          mark results stale and block exports. Explicit local downloads contain selected
          derived records and labels; review them before sharing. No statistical input or
          result is sent to a server or saved in browser storage.
        </p>
        <h2>Synthetic experiments and notes</h2>
        <p>
          Bias Explorer creates invented data in a separate local worker. It never
          replaces your accepted dataset. Predictions and reflections remain in page
          memory, never enter the simulation worker, and clear when you leave the page or
          reload. Experiment settings and results are not saved to browser storage or sent
          to a server.
        </p>
        <h2>Choose safe data</h2>
        <p>
          Use public or synthetic datasets. Do not select personal, sensitive, or
          identifiable information. Software cannot reliably recognize every kind of
          sensitive data.
        </p>
        <h2>What happens when you leave</h2>
        <p>
          The workspace does not save datasets to browser storage. Reloading discards
          unsaved work. Clear or reset terminates workers and removes active references,
          including the last selected file retained in memory for restart. This does not
          promise forensic erasure from browser or operating-system memory.
        </p>
        <h2>Downloads are your choice</h2>
        <p>
          Chart images, visualization data and methodology are downloaded locally only
          when you choose. Selected values and labels may be included; review them before
          sharing. Readiness reports and reproducibility manifests are optional local
          downloads. They omit raw datasets, individual row indices and uploaded filenames
          by default; your text, headers, category selections and aggregate results may
          still be private. Review before sharing. A downloaded report stays on your
          device until you delete it.
        </p>
        <h2>Evidence and private reasoning</h2>
        <p>
          Evidence Checker keeps bounded computed summaries, structured claims,
          source/design assertions and reflections in browser memory. Claims and notes are
          not sent to workers, servers or external AI. Clear session or reload discards
          this research state, along with the readiness project, review decisions, journal
          and presentation responses. Clear-session and readiness resets ask for
          confirmation. Explicit local reports contain private assertions and selected
          computed summaries; review before sharing.
        </p>
        <h2>Loading the website still uses a connection</h2>
        <p>
          This demonstration is hosted on Vercel. Your browser requests pages and assets,
          so Vercel can receive IP addresses and request metadata. The application does
          not send dataset contents or learner responses with those requests. No analytics
          or tracking service is enabled by the application. Extensions and shared devices
          can also affect privacy.
        </p>
        <h2>Promises need verification</h2>
        <p>
          Upload, navigation, and clearing are checked with network and storage canaries.
          These tests do not prove privacy in every environment. Future reports need their
          own review. InsightLab does not claim COPPA, FERPA, or other regulatory
          compliance. This is an explanation, not a legal certification.
        </p>
      </div>
    </article>
  );
}
