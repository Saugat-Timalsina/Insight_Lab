# Release readiness decision

**Conditionally ready, with explicitly documented outstanding requirements.** Date: 2026-12-10. No unresolved confirmed P0/P1 remains after localized remediation. The audit supports preparation for a controlled supervised beta under the recorded workload/privacy limits; it does not authorize public deployment or establish suitability for unsupervised educational use.

## Requirements before public exposure

| Requirement / owner                                  | Acceptance evidence still needed                                                                                                                                                                                                                                                        |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A8-08 — project owner                                | Decide permissions for the actual source/hosting/distribution mode; review original dataset release terms, included dependency assets and required notices. Do not advertise an open-source grant before choosing it. No license was selected by this audit.                            |
| A8-09 — owner / hosting operator                     | Select concrete staging; verify HTTPS, CSP/frame/referrer/nosniff policy, logs/retention, serving behavior, operational limits and update/incident responsibility. Recheck current advisories and installed artifacts. No host/deploy is configured.                                    |
| Target access — owner / pilot reviewer               | Record real target-device and assistive-technology/actual-zoom checks; include Firefox because the option-query crash root cause remains unresolved. Restrict any initial supported-browser/device claim to evidence actually obtained. No Safari/VoiceOver or low-memory-device claim. |
| Scientific / educational scope — qualified reviewers | Expert review of supported methods, assumptions and explanations; educator review of task clarity and consented supervised pilot. Treat learning benefit as a hypothesis. Use public/synthetic data and explicit loss-on-refresh/export guidance.                                       |

A8-08/A8-09 are open P2 findings; the other rows are validation/operational gaps, not invented critical vulnerabilities. Host-specific hardening or scientific changes requiring a major decision were stopped at documentation, consistent with authorization. The owner may choose a limited release mode, but must document its permissions, support scope and remaining limits explicitly.

## What has actually passed

All six modules remain functional. Final unit result: **718/718**; passing tests are not certification. Normal production **252 pass / 3 intentional fixture skips**, opt-in foundation **21 pass / 3 opposite-mode skips**, no retries/flaky/unexpected; strengthened final all-route scans **3/3**. Independent new numerical references: 283 scalar comparisons within tolerance; 30 rule and 24 criterion matrices completed. Actual privacy/injection, export, stale/replacement/cancel/demo/reset/refresh journeys pass. New full-limit and constrained-page-CPU measurements and native desktop/mobile review are recorded in the linked audit reports. Build/type/lint/format and clean locked install pass. No major dependency migration or weakened safeguard.

## Boundaries of this decision

Engineering validation cannot establish empirical causality, source authenticity, institutional approval, regulatory compliance, complete accessibility, forensic erasure, absence of undiscovered vulnerabilities or educational effectiveness. Student assertions remain assertions; counts/reviews are not scientific scores. The manifest is a configuration/summary record, not a source-content hash or reproducibility guarantee. Public DataJam materials informed independent criteria; no current governing rubric or endorsement has been verified.

No remote, push, public deployment, project license selection or Phase 9 work occurred. The owner reviews this audit and decides the next authorization. See [full audit](PHASE_8_AUDIT_REPORT.md), [findings](FINDINGS_REGISTER.md), [test quality](TEST_QUALITY_AUDIT.md) and [security/privacy](SECURITY_AND_PRIVACY_AUDIT.md).
