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
        </div>
      </div>
      <div className="shell footer-bottom">
        <p>An independent project by Saugat Timalsina.</p>
        <p>Not affiliated with or endorsed by The DataJam.</p>
      </div>
    </footer>
  );
}
