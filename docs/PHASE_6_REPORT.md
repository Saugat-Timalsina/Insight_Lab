# Phase 6 completion report — Evidence Checker

2026-12-09. Workspace: `<REPOSITORY_ROOT>`. Approved baseline: **64ff25e**. Five learning tools are available. Research Readiness has not begun; no public release is authorized.

## 1. Implemented capabilities

A guided Claim Builder records question, intended population, variables, method, design, intended claim, direction, generalization scope and limitations. Six categories cover descriptive, association, difference, prediction, causal and population claims. Explicit controls define the meaning being checked; free-text notes are retained without pretending to understand them.

An eight-revision evidence registry connects actual Dataset Doctor profiles, applied Studio metadata and Statistics Lab results with separately identified student design/source assertions and unknown information. Explicit evaluation produces thirty scoped findings, traceability, unresolved assumptions/limitations, investigation steps, related module/resource links, private reflections and safe local JSON/CSV/text reports. The interface uses progressive disclosure, native controls, focusable tables/configuration regions, eight-card paging, clear unavailable/stale/error states and muted concern colors. There is no grade, credibility score, validated conclusion or automatic research narrative.

Pure rule/registry/export logic is separate from typed contracts, existing calculations and client state/UI. The existing Next.js/strict TypeScript/design system and browser workers are preserved; no new dependency or backend is needed. Important files: `src/types/evidence.ts`, `src/lib/evidence/{registry,engine,defaults,scenarios,export}.ts`, `src/content/evidence-fields.ts`, `src/features/evidence/{session-provider,evidence-checker}.tsx`. Statistics/Studio publish projections through small integration hooks. [Complete architecture and definitions](EVIDENCE_CHECKER.md).

## 2. Number and categories of tested rules

All **30 rules**, stable IDs **EC-01–EC-30**, version **1.0**, have explicit triggering/non-triggering and missing-input test outcomes. Every rule declares trigger/input requirements, explanation, evidence references, limitation, investigation, applicable methods and public reference links. Outcomes distinguish narrow consistency, potential concern, missing information, explicit inconsistency and non-applicability; counts are not a quality score.

| Category                   | Rules | Coverage                                                                                    |
| -------------------------- | ----- | ------------------------------------------------------------------------------------------- |
| Traceability               | 4     | Meaning confirmation, current revision, result availability, synthetic/empirical separation |
| Claim alignment            | 5     | Variable/method/category match, direction/uncertainty, contrast/subgroup/ANOVA scope        |
| Statistical interpretation | 7     | Withheld inference, directional intervals, p/null/CI meanings, magnitude, multiplicity      |
| Design and causality       | 4     | Conflicting/unsupported designs, identification, temporal order, alternative explanations   |
| Dataset suitability        | 6     | Provenance, exclusions, duplicates, outliers, precision and measurement                     |
| Scope and prediction       | 4     | Population/coverage fit, extrapolation and training versus validation                       |

“Tested” means deterministic engineering and reference-informed interpretation cases; it does not mean educator or scientific validity certification. [Full catalog and scope](EVIDENCE_CHECKER.md).

## 3. Statistical and methodological validation

**492 unit tests pass**, retaining all 361 prior mathematical/reference tests and adding 131 rule/registry/boundary/export cases. Explicit expected outcomes cover missing/contradictory/stale/undefined/unsupported inputs, opposite direction, zero-crossing uncertainty, p/CI misuse, nonsignificance/equivalence, declared practical criteria, multiplicity counts, subgroup/ANOVA scope, finite targets and source unknowns. Actual original fixtures independently check a balanced r=0/p=1 case and the exact excluded group rows 3,6,…,84. Text-only causal wording cannot change findings when structured meaning is unchanged.

Interpretation review used the primary [ASA statement](https://www.amstat.org/asa/files/pdfs/P-ValueStatement.pdf), [Greenland et al.](https://link.springer.com/article/10.1007/s10654-016-0149-3), [STROBE](https://www.strobe-statement.org/checklists/), [Hernán's public methodological explanation](https://hsph.harvard.edu/profile/miguel-hernan/) and existing verified NIST method definitions. No third-party implementation/data or checklist prose was copied. The prior independent SciPy/closed-form/hand-derived statistical references remain intact; this module consumes their actual results rather than duplicating calculations. Sources accessed 2026-12-09; access limitations are recorded in the contract.

Causality is not automatically rejected for observational designs; it needs appropriate identification and justified assumptions. Reported randomization is not verified. Missing source information is not wrongdoing. IQR/duplicate flags are not confirmed errors. No universal adequate-n or effect threshold is imposed. Educator review of language, reading level and methodological nuance remains required.

## 4. Integration and traceability

One accepted dataset supplies Doctor, Studio, Statistics and Evidence Checker **without reparsing**. Browser journeys verify exactly one import, actual computed revisions, selected identities/counts/intervals, applied configuration and unchanged source records. Bias Explorer cannot register its synthetic experiments as empirical evidence. Student assertions and illustrative examples are explicitly distinguished from computation.

The versioned Evidence Evaluation **1.0** contract preserves Dataset/Analysis/Chart **1.0** compatibility. It records its bounded input, explicit references/revisions, statuses, findings, unresolved questions, limitations and deterministic rule versions. Included and excluded logical row indices identify which records entered the analysis; reason counts remain mutually exclusive, while per-row reason assignments are not part of Analysis 1.0. No raw table, plotting samples or filename is copied into evidence reports.

Draft changes/superseding runs mark prior outputs stale; an evicted or different-dataset binding stays unresolved. The claim never silently follows a newer result. Dataset replacement resets source/design assertions and confirmation while preserving the claim text and explicit stale reference. Changed method/variables/target scope reset dependent reviews. Clear/reload discards research state; claim reset releases its applied evaluation. Session IDs are not global file hashes or authenticity checks; statistical reproduction still requires the original data.

## 5. Demonstration scenarios

| Original computed scenario                          | Scoped lesson                                                                                                          |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Qualified association                               | EC-07 compares the positive point direction without claiming causality                                                 |
| Unsupported causal claim                            | EC-17 asks for identification; observational causal work is not universally invalid                                    |
| Nonsignificance presented as no effect              | EC-12 rejects the proof-of-absence interpretation, not the possibility of a real zero effect                           |
| Unrepresentative-sample generalization              | EC-20 identifies declared sample/target mismatch and convenience selection                                             |
| Statistically precise, practically small difference | EC-13 compares a 0.01-unit point effect with an illustrative one-unit criterion, without proving population triviality |
| Specific ANOVA group difference                     | EC-08 identifies that an omnibus analysis supplies no particular pairwise test                                         |
| Stale bound result                                  | EC-02 rejects a stale revision; numerical alignment requires current evidence                                          |

These scenarios use original synthetic fixtures and actual existing computations. They stay outside the student's accepted research registry and cannot attach as empirical real-world evidence. No educational-effectiveness study has been conducted.

## 6. Tests and production build

| Check                                                | Result                                                                                                                                                                 |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit/reference/rule/input/export suite               | **492 passed**, nine files                                                                                                                                             |
| Full normal production browser/integration           | **198 passed / 3 intentional legacy-fixture skips**, 201 slots, three engines, zero retries/failures                                                                   |
| Final affected-module rerun                          | **78 passed**, all Evidence Checker/loaded-state/Statistics Lab journeys in all three engines after final traceability refinements                                     |
| Separate opt-in foundation checks                    | **21 passed / 3 opposite-mode skips**, serial; normal production restored                                                                                              |
| Typecheck, lint, formatting, example synchronization | Passed after final formatting                                                                                                                                          |
| Normal and opt-in production builds                  | Passed; 14 prerendered routes, five available tools, only Readiness informational                                                                                      |
| Accessibility/reflow/keyboard                        | All seven scenarios and loaded expanded controls/registry/results/traceability at 1440/390/320 in Chromium/Firefox/WebKit; full selected axe A/AA scans, no exclusions |

All previous parser, profiling, mathematical, six-chart/image-export and eight-experiment regressions are retained. The final display-formatting change also passed all 42 Evidence Checker cases; the dense-table layout refinement passed the three-engine loaded-state check. Browser investigation corrected implicit select labels and a nonfocusable scrollable configuration block. Two transient Firefox Bias timing failures passed the unchanged focused tests and final complete run; their origin was not established, and no assertion/engine/timeout was relaxed. [Exact commands and verification limits](TESTING.md).

## 7. Performance and privacy

On M5/24 GiB desktop Chromium, all source caps together (**20,000 rows, 100 columns, exactly 5 MiB**) produce a **2.3-ms displayed median** for thirty-rule evaluation, **2.2 ms** with long text. Three warm runs per case; the engine value includes validation/checks/immutable copying and is rounded to 0.1 ms. UI wall measurement includes automation polling/scrolling/rendering through two frames, peaks at **87.9 ms**, and is not a user input-latency percentile. Largest 10-ms heartbeat gap: **21.9 ms**. A 464,005-character JSON report preserves 20,000 included indices; completed local download measurement is 48.3 ms including automation/download delivery. [Measurement boundaries](PERFORMANCE.md); [raw samples](phase-6-benchmarks.json).

The bounded rule task stays on the main thread; existing heavy data/statistical work stays in workers. No cold-import, worst-case history heap, mobile/low-memory/battery/multi-tab/thermal certification is claimed. No new dependency, persistence, authentication, tracking, external AI, remote dataset path or private DataJam access was introduced.

Canaries verify that filenames/headers/claims/source/reflections remain inert and absent from network/console/WebSockets/storage; private claim/reflection text never enters worker messages. Reports are explicit and contain sensitive learner assertions and selected computed metadata/indices, with constant safe filenames, CSV injection protection, stale blocking and revoked URLs. Clear releases application references without forensic erasure guarantees. [Privacy contract](PRIVACY_AND_SECURITY.md).

## 8. Desktop and mobile screenshots

Actual 1440-px desktop and 390-px mobile screenshots cover each of the seven scenario inputs/results/focused findings, plus a research claim, source/design confirmations, registry, numerical summary, traceability and evaluation/reflection/export flow. Original fictional fixtures are used; no student records or image mockups. The companion `outputs/phase-6/SCREENSHOTS.html` links all captures; source PNGs live in ignored `work/phase6-screenshots/`. All seven focused findings and the main claim/design/registry/traceability layouts were visually inspected on both widths. Tall targets were captured at an expanded viewport height to avoid cropped footer text. Tables and long configuration text intentionally scroll inside named focusable regions.

## 9. Known limitations

Rules inspect explicit structured selections; they cannot reliably understand unrestricted prose, verify assertions/authenticity, discover undisclosed analyses, detect all methodological flaws or establish representativeness/identification/measurement validity. “Consistent” is a local comparison/definition, not approval. Student magnitude/precision/causal/multiplicity judgments need substantive review. The statistical methods and unsupported intervals/models remain those documented in Statistics Lab; there is no new causal, equivalence, post-hoc or out-of-sample validation engine.

The workspace evaluates one structured claim at a time; separate evaluations can be exported for other claims. Session-only work is lost on clear/reload. History is bounded to eight computed entries; evicted refs require explicit rebinding. Reports omit raw data and do not independently verify source authenticity. Exclusion indices are exact, but individual row-to-reason mappings are not retained by Analysis 1.0. No educator/student effectiveness, real Safari/VoiceOver/screen-reader-user, low-memory/heap or public hosting/security/regulatory study was performed. Accessibility/privacy/timing tests are bounded observations, not certification. Independent portfolio project; AI-assisted coursework requires explicit instructor permission.

## 10. Git commit and working tree

A meaningful local commit records this verified implementation, tests, rule/source documentation and measurements after final checks. The delivery copy records its exact resulting hash and clean working-tree status; the tracked report ships in that commit. No remote was configured, no push occurred and no public deployment was made. Starting commit: 64ff25e29dd1b79b86c5eedde5b0fa234812333f.

## 11. Concepts for Saugat to study

1. Distinguish a numerical estimate, conditional uncertainty, hypothesis test, practical decision and scientific claim. Explain what each can and cannot establish.
2. Hand-check a mean-difference orientation and correlation sign, then inspect why a zero-crossing interval qualifies a population-direction claim.
3. Explain p-value conditioning, frequentist coverage and why nonsignificance is not equivalence. Relate this to multiplicity, subgroup selection and ANOVA follow-ups.
4. Separate random sampling from random assignment; review causal identification, temporality, confounding, selection and transport from a sample to a target population.
5. Trace one record through accepted dataset identity, analysis inclusion, excluded-index complement, bounded registry snapshot, claim binding, rule references and safe report. Explain session IDs versus content hashes.
6. Describe deterministic rule versioning, independent expected cases, input guards, generation/request IDs, canceled/stale results, context cleanup and safe text/CSV exports.
7. Review why an explainable rule and a checked box cannot certify source reliability, causal validity or educational effectiveness; plan an educator review before classroom use.

## 12. Readiness for Research Readiness

The typed evaluation supplies explicit statuses, evidence references/provenance, unresolved questions, limitations and rule versions for a future consumer. Research Readiness should consume these scoped findings with learner reflection rather than invent a conflicting research-quality score. Educator review and this phase's acceptance should guide that scope. **Research Readiness has not begun and requires explicit authorization.** The complete six-module vision is preserved.
