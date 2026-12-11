# Phase 8 findings register

2026-12-10. Baseline `70017d9`; baseline locations below refer to that commit. Final locations refer to the audited remediation. [Sealed baseline](BASELINE_FINDINGS.md) and hashed synthetic evidence were saved before application changes. Severity counts: **P0 0, P1 3, P2 6, P3 1**. Eight findings are fixed; two P2 release conditions remain open. No new P0/P1 was found during final verification.

## A8-01 — P1 — Obsolete worker results published as current

- Modules: Statistics, Visualization → Evidence → Readiness.
- Baseline: `src/features/statistics/use-analysis.ts:87`, `src/features/visualization/visualization-studio.tsx:43`. Final guards: `use-analysis.ts:54` and `:102`; `visualization-studio.tsx:37` and `:55`.
- Reproduce: intercept an actual computed worker reply; edit confidence or chart title while pending; release the reply; inspect Evidence revision options. Baseline publishes the older result as current while its producer shows stale settings.
- Expected: an obsolete computation cannot become current downstream evidence. Consequence: incorrect claim/review currency even though numerical values remain correct for older settings.
- Evidence: `evidence/baseline-browser.json`. Remediation: synchronize current configuration identities before callbacks; cancel pending analysis after draft edits; publish charts only when the applied specification still matches the draft. Completed historical records remain explicit.
- **Fixed.** `tests/e2e/audit-regressions.spec.ts` holds real computed payloads and independently checks downstream revision labels in all three engines. Existing replacement, eviction, cancellation and stale tests remain intact.

## A8-02 — P2 — Pending PNG export survives configuration changes

- Module: Visualization. Baseline `src/features/visualization/chart-exports.tsx:49`. Final cleanup `chart-exports.tsx:18`, `:77`, `:90`; lifecycle key `visualization-studio.tsx:364`.
- Reproduce: hold the real canvas blob callback; edit the title, then revert it; release the callback. Baseline downloads an obsolete image after the configuration transition.
- Expected: a configuration transition invalidates pending export work. Consequence: downloaded output can be mistaken for a current export.
- Evidence: `evidence/baseline-browser.json`. Remediation: remount export lifecycle for dataset/applied-spec/busy/dirty transitions; guard asynchronous image/blob completion; revoke temporary conversion URLs on cleanup.
- **Fixed.** New browser regression checks no download after edit-and-revert and an enabled current export. Existing SVG/PNG/data/methodology checks pass. No statistical or chart convention changed.

## A8-03 — P1 — Contradictory population claim bypasses scope review

- Modules: Readiness and Evidence applicability. Baseline `src/lib/readiness/engine.ts:206` and presentation selection `:83`. Final `src/lib/evidence/session.ts:43`, `src/lib/readiness/engine.ts:83`, `:207`; Evidence `engine.ts:779`, `:844`.
- Reproduce: population-category claim with sample-only scope, convenience sampling and a current evaluation. Baseline marks RR-E3 not applicable and omits the population defense prompt despite population concerns.
- Expected: a contradictory scope does not grant an exemption. Consequence: generalization concerns disappear from a downstream checklist.
- Evidence: `evidence/baseline-readiness.json`. Remediation: shared predicate considers either nonsample scope or population category a generalization. No automatic population-validity assertion.
- **Fixed.** New unit and three-engine browser cases require RR-E3 applicability, a scope prompt and retained EC-20 concern. Missing EC-22 information correctly takes precedence over the concern in the criterion's aggregate status; both findings remain available.

## A8-04 — P1 — Optional interval failure hides valid descriptive summaries

- Module: Statistics. Baseline `src/lib/analysis/engine.ts:251`, inferential scale policy `src/lib/analysis/statistics.ts:36`. Final `engine.ts:253`.
- Reproduce: `x\n1e-120\n2e-120\n3e-120\n4e-120`; request descriptive analysis with intervals. Doctor reports the mean, but baseline Statistics makes the whole analysis unavailable when an optional interval hits the scale guard.
- Expected: available descriptive measures survive unavailable optional inference. Consequence: inconsistent module behavior and loss of a valid summary.
- Evidence: `evidence/baseline-descriptive.json`. Remediation: honor inference withholding before evaluating intervals and isolate optional interval failure into an explicit unavailable bound.
- **Fixed.** Fresh composition tests retain mean `2.5e-120`, descriptive availability, interval explanation and unchanged conservative inference policies.

## A8-05 — P2 — Singleton groups display impossible spread range

- Module: Statistics. Baseline `src/lib/analysis/engine.ts:274`; final `:292`.
- Reproduce: `group,x\nA,1.5\nB,2.5`, Welch comparison. Baseline diagnostic says `Infinity to -Infinity` when neither group has an estimable sample SD.
- Expected: explain missing SD estimates. Consequence: scientifically meaningless diagnostic beside a safely unavailable test.
- Evidence: `evidence/baseline-singletons.json`. Remediation: report only available group SDs, their missing count, or a clear no-estimate explanation.
- **Fixed.** A new unit regression covers the all-singleton diagnostic; inherited finite-spread cases remain passing. No fabricated SD or p-value is introduced.

## A8-06 — P2 — Direct causal-design contradiction is missed

- Module: Evidence EC-17. Baseline `src/lib/evidence/engine.ts:694`; final `:695`.
- Reproduce: causal claim, nonrandomized intervention, randomized identification, assignment unknown, and identification notes. Baseline returns generic information instead of a direct inconsistency.
- Expected: conflicting supplied design assertions are identified. Consequence: weaker feedback on a scientifically contradictory claim.
- Evidence: `evidence/baseline-causal-conflict.json`. Remediation: include nonrandomized study in the existing contradiction branch.
- **Fixed.** New regression also preserves conservative handling of unknown information and observational identification requiring external scrutiny. This does not certify any causal claim.

## A8-07 — P2 — Malformed worker envelopes throw or time out

- Modules: three functional workers. Baseline `src/workers/dataset.worker.ts:31`, `statistics.worker.ts:16`, `experiments.worker.ts:7`; final checks start at `:31`, `:15`, `:7` respectively.
- Reproduce: create real worker and `postMessage(null)`; baseline dataset handler fails without a safe reply; the other workers raise uncaught errors.
- Expected: bounded generic failure before dereference, without echoing input, followed by recovery. Consequence: robustness failure at a runtime boundary. No CSV-to-worker-message exploit was established.
- Evidence: `evidence/baseline-worker-envelopes.json`. Remediation: validate object shape, recognized message kinds where applicable, job identity bounds and safe positive request IDs; existing payload validation remains.
- **Fixed.** New integration case probes null, arrays, strings, invalid objects and invalid IDs in all three engines; valid work then succeeds on the same worker. The opt-in technical fixture is separate from functional worker boundaries.

## A8-08 — P2 — Owner license and distribution notices unresolved

- Scope: release/distribution. Baseline `README.md:90`, absent root `LICENSE`/`NOTICE`, `package-lock.json`, original dataset sidecars. Current owner boundary remains in README; inventory in `evidence/license-inventory.json`.
- Reproduce: inspect root license files and installed runtime package manifests/license files. No project license was selected, and no project-level distribution notice set exists. Inventory includes permissive licenses, optional native libvips LGPL and caniuse CC-BY data.
- Expected before a source/distribution release: owner decides permitted use and approves appropriate notices for the actual distributed artifacts. Consequence: unclear downstream reuse permissions and unreviewed attribution obligations.
- **Open — owner condition.** Inventory supplied; no license chosen or third-party code relicensed. Review the chosen source/hosting/distribution mode, bundled assets and applicable notices. Optional LGPL/native tooling is not automatically an incompatible browser dependency. Absence of an open-source license alone is not a prohibition on hosting one's own application.
- Verification: inspect actual release artifact and approved permissions/notices. [GitHub licensing guidance](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository) distinguishes default copyright from an open-source grant.

## A8-09 — P2 — Public-host hardening and operations unverified

- Scope: public deployment. Baseline/current `next.config.ts:2`, `docs/PRIVACY_AND_SECURITY.md:86`; evidence `evidence/baseline-headers.txt` and final local response inspection.
- Reproduce: inspect the production response. CSP, framing, referrer and nosniff controls are absent in local Next responses. No future host/TLS/logging/maintenance policy has been exercised.
- Expected before exposure: host-specific staging verifies headers, HTTPS, logs, asset behavior, input/connection limits and update/incident ownership. Consequence: deployment defenses and privacy statements cannot be inferred from local-only processing.
- **Open — deployment condition.** No demonstrated exploit. No blanket CSP or deployment architecture was introduced without a selected host. Stop that specific change; verify a concrete staging policy before public exposure.

## A8-10 — P3 — Obsolete implemented-module notice

- Module: empty Visualization Studio. Baseline `src/features/visualization/visualization-studio.tsx:453`; final `:456`.
- Reproduce: open Studio with no dataset. Baseline says Research Readiness remains future work.
- Expected: accurately describe the implemented workflow. Consequence: misleading onboarding.
- **Fixed.** Corrected localized text. New all-route browser review rejects the stale notice. Living repository phase gates now point to the completed audit and require separate Phase 9 authorization.

## Risks and limitations, not additional confirmed application defects

Firefox/Playwright option-descendant text querying crashes in this environment; isolated investigation and alternative native-option observation are recorded in [test quality](TEST_QUALITY_AUDIT.md). No assertion or browser project was removed. Root cause remains unresolved. Real Firefox with assistive technology belongs in the release validation plan.

Large page orchestration components (`research-readiness.tsx`, `evidence-checker.tsx`) increase maintenance risk despite separate pure engines. Avoid a redesign during an audit; consider focused extraction when a demonstrated change warrants it. Review scope comparison can conservatively require extra review. Floating-point guards, heuristic inference, unsupported clustered/robust models, toy-model assumptions, physical devices and educator review remain explicit product limits. None is evidence of an unobserved privacy leak or critical statistical error.
