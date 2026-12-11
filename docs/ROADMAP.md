# Development roadmap

## Current gate

Phase 8 independent audit and localized remediation are complete from 70017d9. All six modules remain implemented locally. See the [audit and conditional release decision](audit/PHASE_8_AUDIT_REPORT.md). **Phase 9A release preparation is authorized; stop before publication or pilot participation.** No remote publication/deployment is authorized.

| Stage                       | Deliverable                                                                           | Status                                                                                    |
| --------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 0 Discovery                 | Isolated repository, public-source research, requirements and architecture            | Complete; approved                                                                        |
| 1 Foundation                | Strict Next/TS/Tailwind, real shell/routes and technical fixture                      | Complete; approved                                                                        |
| 2 Dataset Doctor            | Local immutable CSV ingestion, profiling and synthetic examples                       | Complete; approved                                                                        |
| 3 Visualization Studio      | Six charts, numerical alternatives and local exports                                  | Complete; approved                                                                        |
| 4 Bias Explorer             | All eight seeded experiments with learning workflow                                   | Complete; approved                                                                        |
| 5 Statistics Lab            | Eight statistical workflows, supported intervals, design guidance and exports         | Implemented; see Phase 5 report                                                           |
| 6 Evidence Checker          | Structured claims, 30 scoped rules, traceability and local reports                    | Implemented; see Phase 6 report                                                           |
| 7 Research Readiness        | Eight dimensions, 24 contextual criteria, journal, presentation, reports and manifest | Implemented; see Phase 7 report                                                           |
| 8 Independent audit/release | Independent scientific/software audit, targeted fixes and release decision            | Independent audit complete; conditional readiness; publication requires separate approval |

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
