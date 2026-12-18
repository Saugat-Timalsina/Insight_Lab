"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Brand } from "./brand";
import { modules } from "@/content/modules";
export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const details = useRef<HTMLDetailsElement>(null);
  const path = usePathname();
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (open) {
          setOpen(false);
          trigger.current?.focus();
        }
        if (details.current?.open) {
          details.current.open = false;
          details.current.querySelector("summary")?.focus();
        }
      }
    }
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open]);
  function close() {
    setOpen(false);
    if (details.current) details.current.open = false;
  }
  return (
    <header className="site-header">
      <div className="shell header-inner">
        <Brand />
        <nav className="desktop-nav" aria-label="Main navigation">
          <Link href="/" aria-current={path === "/" ? "page" : undefined}>
            Home
          </Link>
          <details className="lab-menu" ref={details}>
            <summary>
              Explore the lab <span aria-hidden="true">⌄</span>
            </summary>
            <div className="lab-dropdown">
              {modules.map((m) => (
                <Link
                  key={m.slug}
                  href={"/" + m.slug}
                  onClick={close}
                  aria-current={path === "/" + m.slug ? "page" : undefined}
                >
                  <span className="mono">{m.number}</span>
                  {m.name}
                </Link>
              ))}
            </div>
          </details>
          <Link href="/about" aria-current={path === "/about" ? "page" : undefined}>
            Our approach
          </Link>
          <Link href="/docs" aria-current={path === "/docs" ? "page" : undefined}>
            Documentation
          </Link>
          <Link href="/testing" aria-current={path === "/testing" ? "page" : undefined}>
            Testing
          </Link>
        </nav>
        <span className="foundation-badge">
          <span />
          Six learning tools available
        </span>
        <button
          ref={trigger}
          className="menu-toggle"
          aria-controls="mobile-navigation"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? "Close" : "Menu"}
          <span aria-hidden="true">{open ? "×" : "☰"}</span>
        </button>
      </div>
      <nav
        id="mobile-navigation"
        className="mobile-nav"
        aria-label="Mobile navigation"
        hidden={!open}
      >
        <Link href="/" onClick={close}>
          Home
        </Link>
        {modules.map((m) => (
          <Link
            key={m.slug}
            href={"/" + m.slug}
            onClick={close}
            aria-current={path === "/" + m.slug ? "page" : undefined}
          >
            {m.name}
          </Link>
        ))}
        <Link href="/about" onClick={close}>
          About
        </Link>
        <Link href="/docs" onClick={close}>
          Documentation
        </Link>
        <Link href="/testing" onClick={close}>
          Testing and verification
        </Link>
        <Link href="/verify" onClick={close}>
          Verify your results
        </Link>
        <Link href="/privacy" onClick={close}>
          Privacy
        </Link>
      </nav>
    </header>
  );
}
