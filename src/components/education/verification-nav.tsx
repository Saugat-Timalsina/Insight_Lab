import Link from "next/link";
export function VerificationNav() {
  return (
    <nav className="verification-nav" aria-label="Verification resources">
      <Link href="/testing">Testing and verification</Link>
      <Link href="/verify">Verify your results</Link>
      <Link href="/project-workflow">A student research workflow</Link>
    </nav>
  );
}
