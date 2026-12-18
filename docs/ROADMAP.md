# Development roadmap

## Phase 10 — scoped local candidate (2026-12-18)

Owner authorized readability, transparent testing, independent worked examples and a student research workflow after relaying December 17 stakeholder feedback. All six existing modules and deterministic engines are reused. See [Phase 10](phase-10/PHASE_10_REPORT.md). Publication/deployment require separate approval; statistics/educator, physical-device/AT and educational-effectiveness evaluation remain open. Listing/newsletter/video/Data Playground opportunities are unconfirmed. Unrestricted feature development is not authorized.

## Current gate

All six modules remain implemented. The sanitized v0.1.0-beta source and personal portfolio demonstration were authorized on December 11. Phase 10 local development continues from dd793cb; its final engineering checks pass, while a new push/release/deployment still requires explicit owner approval. Expert statistics/educator, physical-device/AT/zoom, actual hosted-candidate and classroom/participation work remains open. See [Phase 10 readiness](phase-10/RELEASE_READINESS.md).

| Stage                        | Deliverable                                                    | Status                                                                           |
| ---------------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| 0 Discovery                  | Requirements, architecture and isolated repository             | Complete; approved                                                               |
| 1 Foundation                 | Strict Next/TS/Tailwind, routes and technical fixture          | Complete; approved                                                               |
| 2 Dataset Doctor             | Immutable local CSV profiling                                  | Implemented                                                                      |
| 3 Visualization Studio       | Six computed charts and local exports                          | Implemented                                                                      |
| 4 Bias Explorer              | Eight deterministic learning experiments                       | Implemented                                                                      |
| 5 Statistics Lab             | Eight statistical workflows and supported intervals            | Implemented                                                                      |
| 6 Evidence Checker           | Thirty structured rules and traceability                       | Implemented                                                                      |
| 7 Research Readiness         | Twenty-four criteria and connected local review                | Implemented                                                                      |
| 8 Independent audit          | Scientific/software review and localized fixes                 | Complete; external conditions recorded in dated reports                          |
| 9 Release preparation        | Sanitized licensed source and portfolio beta                   | v0.1.0-beta published with owner authorization; external validation remains open |
| 10 Feedback and verification | Readability, worked resources, fresh references and regression | Local v0.2.0-beta candidate complete; publication/deployment approval withheld   |

## Phase 1 acceptance criteria

- Saugat has reviewed Phase 0 and authorized continuation.
- Preserve the existing docs and isolated Git repository while adding the application.
- Recheck stable versions/security advisories; use compatible TypeScript and ESLint rather than forcing latest; exact direct pins and one package-lock.json.
- Strict TypeScript, App Router, Tailwind tokens, ESLint and Prettier configured, with documented verified npm scripts.
- Home, Dataset Doctor, Visualization Studio, Bias Explorer, Research Readiness, About, documentation, and privacy routes resolve locally.
- Future tool routes explain their incomplete state honestly; no mock uploads, invented analyses, demo counters, or nonfunctional buttons.
- Landing page communicates purpose/audience/independence/local-processing plan with real navigation.
- Reusable semantic navigation, labeled fields, alerts, empty/loading/error states, and chart/table frames are demonstrable.
- Verify 360 px mobile/desktop, 320 CSS px reflow/200% zoom, visible focus, keyboard navigation, menu behavior, reduced motion, and token contrast.
- A small feasibility spike confirms worker bundling/cancellation and chart accessibility/layout under the pinned stack. Keep it a technical check, not a partial Dataset Doctor.
- Build, typecheck, lint, formatting, and appropriate navigation/browser smoke checks pass. Record actual commands and limitations.
- Disable optional telemetry/agent feedback; no AI API, account system, database, external tracking, remote publication, or deployment.
- Update living docs and provide phase mentorship, distinguishing implemented from proposed.

## Subsequent priorities

Dataset Doctor precedes charts so both share one verified data model. Synthetic examples arrive with the first data workflow. After each phase, provide the requested explanation of code files, technology choices, tests, trade-offs, limitations, and study topics.

The full MVP requires all priority workflows to connect end to end. Do not count six separate page shells as six working modules.

## Later opportunities

Statistics Lab is implemented under Phase 5 authorization. Later additions such as cluster/robust/ordinal models, power and other intervals need separately defined validation and scope.

Evidence Checker: transparent deterministic prompts and observations tied to research claims and design; no automated validity guarantee.

All eight Bias lessons are now implemented; educator review and classroom feedback remain outstanding.

Possible future infrastructure: Python/FastAPI/Pandas/NumPy/SciPy, then a database only with a justified persistence requirement and redesigned privacy boundary. Retrieval-based educational help would need an explicit requirement and consent/security review; no API is added speculatively.

## Decisions for review

Review the compatible package baseline, six-chart scope, proposed limits, synthetic-first examples, session-only workflow, light-first visual system, and deterministic non-scoring readiness report. Confirm a license before release. Classroom device constraints and educator feedback can refine subsequent phases without inventing facts now.

**Phase 9A preparation is complete subject to its verification record; Phase 9B/publication/pilot participation require separate authorization and satisfied release gates.**

Recommended Phase 9: owner permissions/notices and staged hosting review, actual target-device/assistive-technology/zoom validation, expert statistical and educator review, then a consented supervised pilot. No public deployment is authorized by the audit. See [release conditions](audit/RELEASE_READINESS.md).

Phase 9A materials and current owner/external conditions: [release report](release/PHASE_9A_REPORT.md). No future infrastructure or analytical feature was added.
