# InsightLab Phase 2 completion report

2026-12-08. Workspace: `<REPOSITORY_ROOT>`. Started from approved baseline **904d43a**, preserving the existing app, six-module vision and pinned dependency tree. No public deployment, remote or Phase 3 implementation.

## Delivered

Dataset Doctor is a working local CSV workspace: standard file input/drop, three clearly synthetic examples, UTF-8/shape/limit validation, progress/cancel/restart, atomic replacement, reset and safe errors. A failed or canceled replacement retains the previous accepted dataset.

Profiles include row/column counts, missing cells/affected rows, exact duplicate excess, raw unique/constants, possible identifiers, and numeric/categorical/date-like/boolean/mixed/unknown inference. Numeric summaries and distributions use all compatible values; explicit numeric inspection of mixed/code-like columns discloses exclusions. Raw preview, searchable completeness table, histogram, paginated raw frequencies and deterministic diagnostic explanations support student investigation. No data correction, arbitrary score, grade or validity certification is produced.

The examples are original fictional tables: Community garden (24×7, complete); After-school workshop (16×6, 12 missing cells and 2 duplicate excess, mixed entries); Neighborhood travel (40×5, 36/4 area split and one high travel value). Sidecars explain construction, codebooks, purpose and limits. License decision remains pending.

## How it works and important files

The root `src/features/dataset/session-provider.tsx` owns one accepted and at most one pending browser worker. Replacements swap on ready only; cancellation terminates a worker; IDs and timeouts guard stale results. File references exist only in browser memory for restart. Navigation shares one accepted session without reparsing; reset/reload clears it.

`src/workers/dataset.worker.ts` reads and validates local Files, retaining raw tuples, numeric summaries and frequency caches. `src/lib/csv/parse.ts` preserves parsed strings and rejects malformed input. `src/lib/profiling/inference.ts`, `profile.ts` and `diagnostics.ts` separate inference, counts and educational rules. `src/lib/statistics/numeric.ts` contains pure numeric routines. `src/types/dataset.ts` defines typed messages and explicit unavailable states. UI components under `src/features/dataset/` request only bounded preview/detail pages. The [module contract](DATASET_DOCTOR.md) documents integration.

No new dependency was necessary. Existing Next/React/TypeScript boundaries keep data out of server components; Papa Parse handles CSV syntax inside the worker. Small semantic SVG/CSS charts plus exact tables meet profiling needs without adding chart machinery. Recharts remains installed for future workspace development. Context and refs fit a single accepted session; worker separation makes cancellation practical while keeping heavy computation off the main thread.

## Statistical validation

**68 unit tests pass.** Independently specified [1,2,3,4,5] gives mean/median 3, sample variance 2.5, SD 1.5811388300841898, Q1 2 and Q3 4. [1,2,3,4] gives Type 7 Q1 1.75/Q3 3.25. [1,2,3,4,100] gives fences -1/7 and exactly one flag. Tests also cover equality at fences, constants, n=0/1, large offsets, underflow/overflow, subnormal unavailable states, protected numeric labels and representable histogram boundaries. Counts/frequencies and all example characteristics have independent expectations.

Means use shifted/scaled compensated sums; SD uses scaled centered deviations with n-1. IQR screening requires n>=4 and IQR>0 and never removes observations. Raw categories preserve case/spaces and use nonmissing denominators. See [statistical methods](STATISTICAL_METHODS.md).

## Test, build and visual results

Normal production build, strict typecheck, lint, formatting, example synchronization and documentation checks pass. The final production browser suite has **51 passed / 3 intentionally skipped**, no retries, across Chromium 159, Firefox 159 and WebKit 27.2. The three skips are the separate Phase 1 opt-in fixture, not Dataset Doctor failures.

All upload/inspection/cancel/restart/replacement/session/privacy journeys and direct worker integration pass. Full axe A/AA-tag checks and document reflow pass at 1440/768/390/320 CSS pixels, with keyboard file-selection/navigation tests. A Firefox native scanner crash was isolated to implicit named-section role resolution and fixed with explicit region semantics; no accessibility rule was disabled.

Rendered clean and mixed profiles were visually inspected at desktop 1440×1000 and mobile 390×844, including full pages, numeric summaries, tables, category bars and diagnostic disclosures. Final screenshots are delivered alongside the chat completion report. See [testing evidence](TESTING.md).

## Performance and retained limits

Final maximum-file worker wall median: **448.9 ms** for **5,242,880 bytes, 20,000 rows and 100 columns** together. Restart through first preview: **830.9 ms**; cancellation: **36.7 ms**. Largest measured UI heartbeat gap: **24.7 ms**. The worker-size series used three repetitions per case on Apple M5/24 GiB/Chromium. No mobile speed guarantee is implied.

Retained caps: 5 MiB, 20,000 rows, 100 columns, 10,000 UTF-16 code units/cell and 256/header. Details and raw synthetic measurements: [performance](PERFORMANCE.md).

## Privacy verification

Three-engine canary tests observed no filename/header/cell content in requests, request headers/bodies, console or WebSockets; no dataset local/session storage, cookies or IndexedDB; and no execution of uploaded HTML/script. Clear/reset terminates workers and releases File/profile/view references. Uploaded content never reaches a server component, upload endpoint or remote service. Page and asset requests still use the loopback server. Cleanup is not forensic memory erasure; browser extensions and hosting configurations remain outside these bounded tests.

## Trade-offs and known limits

Session-only memory loses work on refresh. Conservative identifiers/types require student judgment; missing tokens beyond blanks remain literal. Diagnostics cannot establish representativeness, independence or validity. Calculations use finite doubles and show reasons when unsupported. Exact duplicates do not find near-duplicates. Frequencies are paginated, never merged into Other. Limits bound inputs but accepted/pending raw representations consume more RAM than source bytes.

Real Safari/VoiceOver, classroom-device/low-memory/heap studies, formal security or regulatory review, and release hosting/CSP validation remain outstanding. Light mode only. The existing ESLint support warning remains. No data export, arbitrary missing-token editor, locale date/number guessing, general chart workspace or inferential statistics is included in this phase.

## Visualization Studio readiness and mentorship

The accepted profile and `useDataset()` bounded preview/column API are reusable by Visualization Studio, Statistics Lab, Evidence Checker and Research Readiness. Method version 1.0 and generated column IDs make derived view contracts explicit. Phase 3 should add typed chart-series requests against the same worker table rather than reparse or copy the full raw dataset into React. Six chart types, variable selection and transformations remain unimplemented and need authorization.

Study these concepts: raw values versus analytical views; CSV quoting versus line splitting; missingness and denominators; sample SD versus population SD; Type 7 quantiles; outlier flags versus errors; floating-point spacing and underflow; worker structured cloning and termination; request IDs and atomic state swaps; accessible chart tables; and privacy canaries versus formal guarantees. Begin with the pure unit tests, then trace a load message through the worker and provider to the inspector.

## Git and scope

The meaningful local Phase 2 commit is recorded in the delivery copy and repository history. The completion check confirms clean main and no remotes. No push/publication/deployment occurred. Phase 3 remains gated on further authorization.
