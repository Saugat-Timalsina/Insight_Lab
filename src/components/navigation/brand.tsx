import Link from "next/link";
export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="InsightLab home">
      <svg viewBox="0 0 36 36" width="36" height="36" aria-hidden="true">
        <rect width="36" height="36" rx="9" fill="currentColor" />
        <path d="M10 10v16h16" fill="none" stroke="white" strokeWidth="1.5" />
        <circle cx="15" cy="20" r="2" fill="#5EEAD4" />
        <circle cx="21" cy="15" r="2" fill="#5EEAD4" />
        <circle cx="27" cy="10" r="2" fill="#5EEAD4" />
      </svg>
      <span>
        Insight<span className="brand-light">Lab</span>
      </span>
    </Link>
  );
}
