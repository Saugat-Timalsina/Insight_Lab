# Contributing

Intended repository: [Insight_Lab](https://github.com/Saugat-Timalsina/Insight_Lab). Publication and a project license are pending. Do not assume an open-source grant or submit third-party/private material. Owner must set contribution terms before accepting outside code; no CLA or automatic ownership transfer is imposed here.

Feature development is frozen during release preparation. Read AGENTS.md, README and module/audit contracts. Propose a narrowly scoped synthetic reproduction; preserve all six modules, statistical conventions, immutable source data and local-only processing. Discuss scientific/architecture changes before implementation. Disclose AI assistance and references; do not submit confidential coursework/student records.

Use pinned Node 24.22.0/npm 11.19.1, `npm ci`, then typecheck/lint/format/unit/build and relevant production browser tests. Add independent regression evidence for a real defect; do not weaken assertions, retries, limits or privacy safeguards. Record commands actually run and untested devices. Check relative docs links with `node scripts/check-documentation-links.mjs`. CI is prepared locally, not yet verified on GitHub.

Use issue/PR templates with synthetic examples and exact versions; never include credentials, private filenames or learner exports. Security-sensitive reports follow SECURITY.md. No push/deploy/license change or pilot participation is authorized by these guidelines. Maintainers review the exact candidate and relevant release requirements separately.
