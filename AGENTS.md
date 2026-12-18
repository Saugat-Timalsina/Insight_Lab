# InsightLab contributor and agent instructions

## Scope and phase gate

- Phase 10 authorization (2026-12-18): continue from existing public baseline dd793cb on a dedicated local branch. Scoped readability, verification resources, independent reference tests and documentation are authorized. Preserve six modules, formulas/conventions, local data and existing licensing/attribution. No history rewrite, push, release, production deploy, paid service, outreach or participants without separate approval. The original private repository/backup must remain unchanged. This supersedes the feature freeze only for the requested Phase 10 scope.

- Work exclusively in this repository root. Never edit unrelated projects or parent repositories.
- Current state: owner authorized licensing and source publication of the cleared sanitized v0.1.0-beta candidate to https://github.com/Saugat-Timalsina/Insight_Lab on 2026-12-11. Apply LICENSE_SCOPE.md; retain upstream terms. Feature development is frozen. Preserve the original private repository and verified backup. The owner separately authorized a Vercel Hobby personal portfolio demonstration and a verified live URL in the README on 2026-12-11. No analytics, tracking, databases, paid service or purchased domain is authorized. Device/educator validation, outreach and pilot participation remain separate gates.
- Read README, PRODUCT_REQUIREMENTS, ARCHITECTURE, PRIVACY_AND_SECURITY, and the development log before substantive work.
- No GitHub publication, remote setup, public deployment, or paid service without explicit authorization.
- This is an independent portfolio project; do not prepare academic submissions without explicit instructor permission for AI-assisted development.
- Do not delegate to other agents unless the user or a later applicable instruction explicitly requests it.

## Product and evidence

- Teach reasoning; do not generate research answers, fabricate results, or simulate working functionality with hardcoded outputs.
- Dataset Doctor, Statistics Lab, Visualization Studio, Bias Explorer and Evidence Checker are implemented. Research Readiness is implemented. Describe future work honestly.
- Keep implemented, tested, proposed, and incomplete work distinct in documentation and user-facing copy.
- Link primary public sources and record access dates for research. Never enter student records, Slack channels, restricted course materials, or proposal/feedback archives.
- InsightLab is not affiliated with or endorsed by The DataJam. Readiness reports are self-assessments, not grades or certifications.
- Never copy third-party material into the tracked repository without checking redistribution rights.

## Data and security boundary

- Process uploaded CSVs only in browser memory; never send rows, headers, profiles, filenames, charts, or student responses to servers, telemetry, logs, or third-party services.
- No accounts, authentication, AI APIs, tracking, advertising, or databases in the MVP.
- No dataset persistence by default. Clear data explicitly and on reload; revoke generated object URLs.
- Preserve source values. No automatic deletion, deduplication, imputation, coercion, or outlier removal.
- Enforce documented input and workload limits; cancellation and errors must leave the last accepted dataset intact.
- Treat every header, cell, filename, and student response as untrusted text. Avoid unsafe HTML, evaluated code, and prototype-key indexing.
- Use explicit student-controlled downloads. Protect any spreadsheet-compatible exports against formula injection.
- Do not claim COPPA, FERPA, or other regulatory compliance.

## Architecture and implementation standards

- Use Next.js App Router, strict TypeScript, Tailwind, and npm after approval. Pin compatible stable versions and commit the lockfile.
- Keep CSV handling, numeric calculations, simulation models, readiness rules, and UI separate.
- Use pure statistical functions, typed result/error states, internal column IDs, immutable records, and versioned deterministic simulations.
- Centralize limits and parsing/inference policies. Display analysis denominators and exclusions.
- Prefer small functions and native semantic controls. Avoid dependencies without a concrete need.
- Keep raw data out of React server components, server actions, route handlers, URLs, and browser storage.
- Never use `--force` or `--legacy-peer-deps` to hide incompatibilities. Recheck registry metadata before installing.

## Validation and documentation

- Add meaningful unit and end-to-end tests for computation, input boundaries, state transitions, privacy, accessibility, and user journeys as those features are implemented.
- Use independently calculated reference fixtures; do not use the function under test as its own oracle.
- Run the checks appropriate to each change. Do not claim unrun tests or broaden testing without a reason.
- Keep README and living docs current. Record decisions, limits, tests, and outstanding issues in DEVELOPMENT_LOG.
- For every completed phase explain what works, how it works, technology rationale, important files, trade-offs, tests, limitations, and study topics.
- Inspect existing files and Git status before editing. Avoid destructive cleanup and do not change global tooling or Git identity.
