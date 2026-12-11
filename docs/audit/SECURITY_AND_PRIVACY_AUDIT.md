# Security, privacy and distribution audit

2026-12-10. Agent-performed code/build review and local synthetic probes, not penetration-test certification or regulatory/legal approval. Scope is the pinned normal production application on loopback; a future public host remains untested.

## Observed data boundary

Inspected upload/session providers, all three functional workers, pure engines, CSV/SVG/JSON/PNG/report exporters, routes and production assets. No upload handler, server action accepting learner data, database, account, external font, analytics, AI API or dataset persistence path was found. Source scanning found no unsafe HTML/evaluated-code/browser-storage/network-send API in application source. React text rendering, internal column IDs and bounded immutable projections avoid treating headers/cells/claims as code or object keys.

Fresh `audit-release-checks.spec.ts` injects original source, filename and learner canaries through actual upload → statistics → claim/evaluation → readiness → CSV export → clear/reload. In Chromium, Firefox and WebKit, no canary appears in request URLs/headers/bodies, console, WebSockets or browser storage; no external request is observed. Learner text stays out of worker messages. HTML remains inert; spreadsheet-leading formulas are escaped; readiness reports omit source filenames and individual row-index arrays; generated URLs are revoked. Inherited deeper chart/statistics/evidence/readiness injection/export suites also pass in the full run. These observations cover executed paths, not every possible browser extension, compromised host or OS.

Exported free text, headers, selected categories and aggregates can remain sensitive. A student must review intentional downloads; “local processing” does not mean downloaded reports are anonymous. Clear/reload releases application references, not guaranteed forensic erasure or removal of browser-managed downloads/backups. Raw source values are preserved; no silent cleaning is performed.

## Runtime and input boundaries

Input caps remain 5 MiB, 20,000 data rows, 100 columns, 10,000 UTF-16 code units/cell and 256/header. Malformed UTF-8/CSV, over-limit inputs and invalid pairings are rejected without replacing accepted data. Request IDs, dataset identities, termination and watchdogs bound work. Functional worker envelope validation is strengthened in A8-07; actual malformed messages recover on the same worker in all engines. This was a robustness defect, with no established CSV-to-message exploit. A8-01/A8-02 close stale-publication/export races that could mislabel evidence.

Finite input caps do not guarantee low memory: CSV strings, parsed records, indexes, derived tables and message cloning expand memory. Supported charts, categories, permutation counts and simulations have separate bounded policies. The performance audit measures cleanup proxies and documents excluded worker/native/OS memory.

## Dependencies and advisories

Fresh **`npm ci`**, **`npm audit --json`** and **`npm ls --all --json`** completed. Known advisory count: **0** for the installed locked tree, baseline and final. React/react-dom **19.3.1**, Next **16.5.1**, Node **24.22.0**, npm **11.19.1**. Package manifest and lockfile remain unchanged. Snapshot: [npm-audit-final.json](evidence/npm-audit-final.json).

Primary advisories checked on 2026-12-10: [React RSC GHSA-xqc2-xf4c-x3h3](https://github.com/react/react/security/advisories/GHSA-xqc2-xf4c-x3h3) lists React RSC 19.3.1 as patched; [Next GHSA-673q-mjm6-r5xr](https://github.com/vercel/next.js/security/advisories/GHSA-673q-mjm6-r5xr) lists affected Next 16.0.0–16.4.0 and patch 16.4.1. Installed Next 16.5.1 is outside that range. Next vendors an RSC canary, so top-level React version alone is not a framework security proof. No `use cache`/learner Server Action path was found. Zero reported advisories is a dated scanner result, not absence of undiscovered vulnerabilities; recheck immediately before release.

Clean installation warns that ESLint 9 is unsupported; it is development tooling and no forced major migration is justified during this audit. npm leaves optional fsevents' install script unapproved; no global script permission was granted. Required build/type/lint/browser checks still succeed. No `--force`, `--legacy-peer-deps` or new dependency was used.

## Production and owner conditions

Local response header fields are retained in [production-headers.txt](evidence/production-headers.txt); header text line endings and terminal separator whitespace are normalized for Git. CSP, frame policy, referrer policy and nosniff are absent from the local response. **A8-09 remains open:** choose a host-specific policy and verify HTTPS, headers, logs, asset behavior, operational limits, update responsibility and incident contact on staging before exposure. Source privacy tests do not audit hosting logs. No deploy or generic CSP migration is authorized.

**A8-08 remains open:** [installed runtime license inventory](evidence/license-inventory.json) records 68 baseline nondev manifests, including permissive licenses, optional libvips LGPL and caniuse data CC-BY. Actual distribution mode determines applicable obligations. Review project/dataset permissions and notices without inferring incompatibility from a license label or inventing a license grant. No project license was selected; no third-party license text was copied into the repository. A source release advertised as open source requires an appropriate owner grant; proprietary hosting and source redistribution are distinct decisions.

No real student data, restricted academic material, paid service, remote push or external message was used. No COPPA/FERPA, institutional endorsement, security certification or legal compliance claim is justified.
