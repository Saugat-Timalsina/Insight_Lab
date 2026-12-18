# Phase 10 baseline audit

2026-12-18, America/New_York. Branch `phase-10/educator-feedback-verification`, baseline `dd793cb48e26ff5fcb145bc4818395855f9172ce`. This existing sanitized release checkout matched public main via a read-only GitHub API check. The separate original private repository remains at 30192b1, with its verified backup intact. No reinitialization or history rewrite. Initial working tree was clean.

Reviewed all six functional route/component boundaries, Home/About/Docs/Privacy, design tokens/global and module typography, provider/worker architecture, statistical definitions, tests, dated accessibility/scientific audits and current license/release requirements. The owner supplied paraphrased December 17 feedback from Joey Stuter and Caiti Minahan. This is stakeholder readability/transparency feedback, not independent statistical sign-off, classroom evaluation or confirmed DataJam adoption.

Node 24.22.0/npm 11.19.1 match the pinned toolchain. Playwright 1.65.2 Chromium/Firefox/WebKit engines were installed and executed, two workers, zero retries. NumPy 2.0.2/SciPy 1.13.1 are available independently for scientific references; no Python runtime was added to the product.

| Command                                    | Actual baseline result                        |
| ------------------------------------------ | --------------------------------------------- |
| npm ci                                     | Pass, exact lockfile; no dependency upgrades  |
| npm run typecheck                          | Pass                                          |
| npm run lint                               | Pass                                          |
| npm run format:check                       | Pass                                          |
| npm run test:unit                          | 718 passed / 14 files                         |
| npm run build                              | Pass, normal production build                 |
| npm run test:e2e                           | 255 passed / 3 intentional skips / 0 failures |
| node scripts/check-documentation-links.mjs | Pass                                          |

[Execution record and durations](evidence/baseline.json). Raw console logs remain ignored locally because build/test tooling can print machine paths. The normal suite deliberately skips one opt-in foundation fixture test per engine; normal-mode assertions still verify that route is unavailable. Browser launch uses required macOS permissions established in prior work. No test was weakened. npm warns that the pinned ESLint release is unsupported; installed dependency versions remain frozen for this phase.

Observed presentation issues: base body is 16px but many tool instructions/labels override it to 12–15px; recommendations/repeated onboarding increase page length; eight tall Bias lesson cards delay the activity; Statistics empty-state copy incorrectly calls implemented Readiness future work. Existing native details elements already support progressive disclosure and should be reused. Counts, design gates, unavailable states, source preservation, stale-result warnings, explicit downloads and local data boundaries are retained.

Historical 283 scalar comparisons, 30 rules and 24 criteria are documented prior evidence; fresh scientific execution and new worked examples are recorded separately in the Phase 10 statistical report. Before screenshots are native Chromium renders of synthetic loaded states at 1440×1000 and 390×1000; all six modules and four public pages are included. Visual measurements are not a human usability study. Real Safari/VoiceOver, physical touch/low-end classroom hardware, native zoom, qualified statistical review and educational effectiveness remain unperformed/open.
