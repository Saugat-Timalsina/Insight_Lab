import type { CSSProperties } from "react";
const paths: Record<string, React.ReactNode> = {
  arrow: (
    <>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </>
  ),
  table: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 9h18M9 9v11M15 9v11M3 14h18" />
    </>
  ),
  function: (
    <>
      <path d="M8 20c4 0 3-16 8-16M7 10h10M5 20h3M15 4h4" />
    </>
  ),
  chart: (
    <>
      <path d="M4 4v16h16M8 15l4-5 4 2 4-7" />
    </>
  ),
  branch: (
    <>
      <path d="M6 5v9a4 4 0 0 0 4 4h8M6 10h6a4 4 0 0 0 4-4V5" />
      <circle cx="6" cy="4" r="2" />
      <circle cx="17" cy="4" r="2" />
      <circle cx="20" cy="18" r="2" />
    </>
  ),
  evidence: (
    <>
      <path d="M14 3H5v18h14V8zM14 3v6h5M8 13h8M8 17h5" />
    </>
  ),
  checklist: (
    <>
      <path d="m3 6 2 2 3-4M11 6h10M3 13l2 2 3-4M11 13h10M11 20h10M3 20h4" />
    </>
  ),
  shield: (
    <>
      <path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
  book: (
    <>
      <path d="M12 5v16M12 5C8 2 3 4 3 4v15s5-2 9 2c4-4 9-2 9-2V4s-5-2-9 1Z" />
    </>
  ),
};
export function Icon({
  name,
  className,
  style,
}: {
  name: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      style={style}
    >
      {paths[name] ?? paths.book}
    </svg>
  );
}
