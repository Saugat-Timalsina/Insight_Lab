import Link from "next/link";
import { Icon } from "./icon";
export function ActionLink({
  href,
  children,
  secondary = false,
}: {
  href: string;
  children: React.ReactNode;
  secondary?: boolean;
}) {
  return (
    <Link
      className={secondary ? "button button-secondary" : "button button-primary"}
      href={href}
    >
      {children}
      <Icon name="arrow" />
    </Link>
  );
}
export function Notice({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <aside className="notice">
      <Icon name="shield" />
      <div>
        <strong>{title}</strong>
        <div>{children}</div>
      </div>
    </aside>
  );
}
export function PageIntro({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="page-intro">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      {children != null && <div className="lede">{children}</div>}
    </header>
  );
}
export function LoadingStatus({ children }: { children: React.ReactNode }) {
  return (
    <p className="status-line" role="status">
      <span className="status-dot" />
      {children}
    </p>
  );
}
