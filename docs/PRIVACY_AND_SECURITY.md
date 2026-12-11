# Privacy and security

## Phase 9A preparation (2026-12-10)

Compatible production headers are locally tested; CSP retains inline scripts/styles and is not a strict nonce policy. No learner data path/storage/analytics added. A8-08/A8-09 remain open pending owner distribution and actual hosting evidence. Native Safari smoke is limited; current privacy/operations conditions are in [release requirements](release/RELEASE_REQUIREMENTS.md).

## Phase 8 audit (2026-12-10)

Fresh locked install/audit reports zero known advisories. Source/build review and fresh three-engine source/learner canaries support the observed local-only data boundary. Functional worker envelopes reject malformed messages; obsolete publication/export races are fixed. Public hosting/TLS/headers/logging and owner distribution/notices remain open conditions. No certification, regulatory claim, forensic-erasure promise or license choice is added. See [security/privacy audit](audit/SECURITY_AND_PRIVACY_AUDIT.md).

## Phase 7 readiness boundary (2026-12-10)

Readiness adds only browser-memory project assertions, review reasons, journal entries and presentation responses. Actual Evidence Checker evaluations are retained in the existing provider (four snapshots); existing module outputs remain bounded to eight. No raw dataset is copied into readiness state, reparsed, sent to workers for readiness, persisted or transmitted. Explicit local report/manifest projections strip logical included/excluded row arrays, tables, marks and uploaded filenames; headers, selected categories, free text and aggregate results may still disclose sensitive information. A plain-text preview and existing formula-safe CSV avoid executing user content. Downloads are fixed-name, explicit and revoke URLs. All reset/delete/rebind actions explain consequences and require confirmation where they discard student work. Clear session releases data/evidence/project/reviews/journal/responses; refresh/closure also loses them. Isolated demo state never publishes into accepted research. [Full contract and limitations](RESEARCH_READINESS.md).

## Phase 6 evidence and reasoning boundary (2026-12-09)

Evidence Checker keeps private structured claims, design/source assertions, reflections and up to eight computed summary revisions in browser memory. No claim/notes enter workers, URLs, logs, storage, server components, external AI or remote requests. Raw data remain in the accepted source worker; evidence projections omit full tables, graphical samples and filenames while retaining counts/estimates/configuration and included logical row indices. Bias simulations never enter the empirical registry; isolated demonstrations cannot attach to research. Clear/reload releases research state; replacement marks old outputs stale and resets design/source assertions. Explicit reports contain private text, selected summaries and logical indices; review before sharing. Safe fixed filenames, text rendering, formula/control escaping, stale-report blocking and URL revocation preserve prior boundaries. These are scoped engineering mitigations, not security/regulatory certification. [Full boundary and limitations](EVIDENCE_CHECKER.md).

## Phase 5 analysis boundary (2026-12-09)

Statistics Lab requests selected numeric/category values from the accepted source worker, then computes in a separate browser worker. No File reparse or external data request. Raw values of the selected pair-ID column are checked in the source worker and are not forwarded as IDs to the analysis worker; results/exports omit filenames. Full derived tables stay in that worker until explicitly paged/downloaded. Stale/canceled results cannot export; download generations and object URLs are cleaned up. JSON/CSV can contain selected derived observations and labels and are explicitly disclosed to the student. No accounts, AI, backend, tracking, storage or new dependency was added. Same-origin browser blob resources are local; privacy canaries cover actual request contents, console, WebSockets and persistent storage. These checks are not security certification.

## Phase 4 boundary (2026-12-09)

Bias Explorer never receives an uploaded File or student dataset. Its dedicated worker receives only validated experiment ID, numeric seed and bounded primitive parameters. Prediction/reflection text remains in React page memory and never enters worker messages, URLs, storage, logs or network requests. Eight lesson resets and seed/replay/cancel cannot clear the accepted dataset. Page navigation/reload discards notes; no exports or persistence were added. Browser canaries inspect network/console/WebSockets/worker messages/storage and inert script-like text; those bounded checks are not a formal security guarantee. Reference links are ordinary user-activated links, without embedded external assets.

## Phase 3 chart/export boundary

Visualization Studio queries the same accepted local worker; no upload, remote renderer, AI API, telemetry, storage or new dependency is added. Canary checks cover chart configuration/group inspection, all four export formats, request URLs/headers/bodies, console, WebSockets and browser storage. Untrusted headers, categories, titles and axis labels render as text. SVG uses escaped XML and generated finite geometry without scripts/HTML/external references. PNG conversion happens in browser canvas.

Downloads are explicit, use constant safe filenames, and may contain selected values and labels. CSV contains full eligible pairs or derived summaries; metadata preserves applied settings, variable identities, counts and limits. Formula/control-prefixed textual CSV fields receive an apostrophe; actual numeric signs are retained. Raw data do not change. This mitigation is tested against documented prefixes, not certified across spreadsheet apps. Downloaded files remain on the device until deleted.

Temporary URLs are revoked and stale asynchronous downloads are suppressed after dataset/component cleanup. Clear/replacement/reload preserve the existing worker/session boundary. Page/assets still reach the loopback server; cleanup is not forensic erasure. Hosted CSP/headers, extensions and real assistive-technology/security/regulatory assessments remain outside this local acceptance scope. Historical requirements and observations below are retained with their phase context.

## Phase 2 verified implementation

Dataset Doctor accepts local Files and bundled synthetic examples. A worker reads bytes, validates shape/encoding and profiles in memory. No upload endpoint, server action, analytics, remote log, dataset storage, cookie or account is added. Source rows never enter a server component or URL. Error messages do not echo raw cells. Generated column IDs, positional arrays and Maps handle prototype-like headers safely; React renders source values as text.

Canary browser tests in Chromium, Firefox and WebKit inspect every request URL, headers and body, console entries, WebSockets, localStorage, sessionStorage, cookies and IndexedDB. They exercise upload, preview and column inspection; no canary data escaped or persisted, and HTML/script payloads remained inert. Session tests verify one import across navigation, failed/canceled replacements retaining accepted data, reset termination, and reload clearing. These are bounded acceptance observations, not proof against compromised browsers/extensions or future integrations.

Limits are enforced and benchmarked: 5 MiB, 20,000 rows, 100 columns, 10,000 UTF-16 code units/cell, 256/header. See [contract](DATASET_DOCTOR.md) and [benchmarks](PERFORMANCE.md). Clear releases worker/File/UI references; it is not forensic memory erasure. Assets/page requests still reach the loopback server. No report/export exists in Phase 2. CSP/host-header validation, real hosting logs and regulatory review remain release work.

Historical Phase 0/1 observations below describe those phases; their unimplemented-controls statements are superseded by this update.

Version 0.1, 2026-12-08. **Phase 2 implementation, threat model and bounded verification; not a security guarantee or regulatory assessment.**

## Data-minimizing MVP

Uploaded datasets, headers, filenames, profiles, selected chart data, readiness responses, and reports remain in browser memory. No accounts, student identity fields, tracking, advertising, AI APIs, remote assistance, upload APIs, or database are planned.

Display before file selection: “Use public or synthetic data. Do not select personal, sensitive, or identifiable information. InsightLab processes your file in this browser. Reloading clears unsaved work.”

The software cannot reliably identify or redact every sensitive dataset. A warning is not a privacy detector. Do not claim COPPA, FERPA, or other compliance without qualified review.

## Trust boundaries and threats

| Threat                            | Required mitigation                                                                                             | Future verification                                              |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Accidental network disclosure     | No user-data fetches, forms, beacons, WebSockets, external logs, remote fonts/embeds, or server component props | Canary network checks across every workflow                      |
| Malformed/oversized input         | File and shape limits, explicit encoding checks, structural parse errors, worker cancellation                   | Boundary and malformed fixtures                                  |
| HTML/script in cells or responses | React text rendering, no dangerouslySetInnerHTML/eval, no user-derived SVG/HTML execution                       | Injection payload browser checks                                 |
| Prototype keys in headers         | Positional raw arrays and generated column IDs; no merging user-keyed objects                                   | **proto**/constructor/toString fixtures                          |
| CSV formula injection             | MVP uses plain text/JSON reports; any future CSV/TSV export uses formula-safe escaping                          | Leading =,+,-,@,tab,CR/LF and whitespace-prefixed payload checks |
| Silent data corruption            | Raw immutability, conservative inference, explicit analytical policies, exact errors                            | IDs, unsafe integers, mixed columns, bad quoting fixtures        |
| Resource exhaustion               | 5 MiB, 20,000 rows, 100 columns; bounded previews/charts; abort worker on breaches                              | At/above-limit files, long cells, rapid replacement              |
| Stale computation                 | Dataset revision/request IDs, cancellation and worker termination                                               | Race and replacement tests                                       |
| Shared device/report exposure     | No persistence; clear button; explicit downloads and warning before sharing                                     | Reload/clear/object URL tests                                    |
| Supply-chain or hosting logging   | Pin/lock/review dependencies, disable optional dev telemetry, review hosting logs before release                | Dependency audit and release review                              |

## Input policy

Accept UTF-8 .csv files only initially, optional UTF-8 BOM and standard quoting/newlines. Extension is a hint, not sufficient validation; MIME may be absent or inaccurate. Inspect content, reject NUL/binary content and invalid encoding, and reject malformed records. Do not accept ZIP, XLS/XLSX, macros, arbitrary URLs, or executable content.

Limits: 5 MiB, 20,000 data rows, 100 columns, 10,000 characters/cell, 256 characters/header; abort with a useful error rather than truncation. Reject blank or duplicate headers with guidance to rename them in the source. Preserve leading/trailing whitespace in original nonmissing values. Bound allocations by file size and stop on shape errors. The character limits are checked as data are parsed; the absolute file bound also limits pre-validation exposure.

Never remove duplicates, outliers, missing rows, or suspicious formula-looking source values automatically. Display them safely as literal text and explain the concern.

## Exports

MVP readiness exports are UTF-8 plain text and JSON, made by explicit student action from a report preview. Include student-entered content, generated rule observations, schema/rule versions, and a disclaimer. Exclude dataset cells and filename by default; any context is an explicit, visible selection. Reports can still contain sensitive free text, so remind students to review before sharing.

Construct downloads using Blob and a constant safe filename, then revoke the object URL. Never render report strings as HTML. JSON is not to be embedded into executable scripts.

No CSV export is required by the MVP. If added later, CSV quoting alone is insufficient against formulas. Use Papa's escapeFormulae option plus a documented policy/test set for leading whitespace and control characters; preserve the raw original and explain that an export-safe representation may differ. Do not claim universal protection across spreadsheet apps without testing.

## Clearing and retention

Keep active data in worker/browser memory only. A clear action terminates workers, removes previews/charts/responses, clears file-input state, and revokes object URLs. Reload ends the session. This is application reference cleanup, not forensic erasure from browser/OS memory. Downloaded files remain on the student's device until they delete them.

No service worker, IndexedDB, localStorage, or cookies for datasets or responses. Do not include user data in console logs, exception messages sent elsewhere, URL state, browser history, or serialized server props.

## Application and hosting configuration

Use self-hosted/static assets and a restrictive CSP validated against actual Next/worker requirements; do not blindly set connect-src none if the app needs same-origin chunks/examples. Avoid unsafe-eval in production. Review frame-ancestors, object-src, base-uri, referrer policy, content-type handling, and worker-src in the release environment.

Set NEXT_TELEMETRY_DISABLED=1 for development/build commands after initialization. Disable any scaffold's optional agent-feedback/telemetry feature. Development framework telemetry differs from student tracking, but neither is needed here.

Even a static host can receive IP addresses, request metadata, and access logs for loading pages. Review hosting configuration and wording before any release; “file contents stay local” does not mean “the internet receives no requests.”

## Source and review

[Papa Parse documentation](https://www.papaparse.com/docs), accessed 2026-12-08, documents local file parsing, abort behavior, and export escaping. Browser network, storage, and injection checks are planned; none have run against an application in Phase 0.

## Phase 1 verified boundary (2026-12-08)

The current public site has no dataset input, student form, account, tracker, advertising, external font, or AI service. The scientific proof uses a fixed synthetic string on a separately enabled route and stores only transient browser state.

Production browser tests observed no external page requests and no localStorage/sessionStorage/cookies during the checked home-to-privacy journey. The normal build returns 404 for the fixture. This is a foundation smoke check, not a user-upload canary test or full security audit.

No data processing limit, secure export, dataset clearing, or malformed-file guarantee has been implemented. Those controls and broader canary/security tests remain requirements for later phases. CSP and hosting-header validation remain release work; no compliance certification or deployment was performed.
