import Link from "next/link";
import { Brand } from "./brand";
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="shell footer-main">
        <div>
          <Brand />
          <p>Think critically. Analyze confidently.</p>
        </div>
        <div className="footer-links">
          <Link href="/about">About</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/docs">Documentation</Link>
          <Link href="/testing">Testing and verification</Link>
          <Link href="/verify">Verify your results</Link>
          <a href="/legal/THIRD_PARTY_NOTICES.txt">Licenses and notices</a>
        </div>
      </div>
      <div className="shell footer-bottom">
        <p>An independent beta portfolio project by Saugat Timalsina.</p>
        <p>Not affiliated with or endorsed by The DataJam.</p>
      </div>
    </footer>
  );
}
