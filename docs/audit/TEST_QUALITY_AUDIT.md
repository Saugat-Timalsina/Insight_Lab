# Test quality and final verification

2026-12-10. The baseline's **548 unit passes / 231 browser passes** were independently reproduced before remediation. They did not detect A8-01's producer-currentness races, A8-03's contradictory-scope exemption or A8-04's optional-result composition failure. Test quantity alone was therefore insufficient.

## Added assurance

- Fresh SciPy/NumPy fixtures use a new generator/seed with no app imports or inherited expected data: 33 method fixtures and 99 probability cases, 283 scalar comparisons.
- Hand/analytic contracts independently check all six charts and eight simulations, parameter extrema/options, missing pairs, sparse/degenerate data and numerical boundaries.
- New regression units test composition and contradictory structured evidence, not only low-level formulas.
- Browser regressions hold **actual computed** worker payloads and actual canvas callbacks. They verify downstream revision currency and absence of obsolete downloads after draft transitions; they do not fabricate numerical output.
- Native integration probes malformed envelopes and subsequent valid recovery on the same real worker.
- Fresh all-route semantic/reflow/reduced-motion checks and source/learner canaries exercise actual production workflows in all three engines. Prior meaningful assertions remain unchanged.

Final unit result: **718/718 across 14 files** (548 inherited +170 new). Full normal production result: **252 pass, 3 intentional fixture-mode skips, 255 slots**, **446.589 seconds**, no retries, flaky or unexpected outcomes. Separate opt-in foundation result: **21 pass / 3 normal-mode skips**, followed by a restored normal build. The skipped cases are mutually exclusive fixture modes, not omitted functional modules.

## Firefox failure investigation

Two new race tests initially crashed Firefox during `getByLabel(...).locator("option").allTextContents()`. Serial replay reproduced the crash. Cloning actual worker messages into fresh MessageEvents did not eliminate it. Independent isolation then showed:

| Probe                                                      | Option-descendant query | Native select.options read |
| ---------------------------------------------------------- | ----------------------- | -------------------------- |
| Minimal literal select without application/workers         | Pass                    | Pass                       |
| Normally loaded application without delayed-worker harness | Firefox crash           | Pass                       |

Only the observation method was changed to `Array.from(select.options, option => option.textContent)`, preserving the full option-label count and no-current-revision assertions. No browser project, test, timeout, retry policy or assertion was removed/weakened. Focused final audit cases passed **21/21**, then the complete suite passed. The Gecko/Playwright interaction's root cause is **not established**; this is not proof that an application or browser defect was fixed. Real Firefox/assistive-technology review remains a release condition. Synthetic diagnostic evidence is retained privately with the original repository; it is excluded from this sanitized public tree. See [redaction record](../release/PUBLICATION_REDACTIONS.md).

A hand histogram expectation was corrected from 2/ 3/1 to 2/2/2 after inspecting the stated edges; a perfect-correlation assertion uses a declared floating-point tolerance; readiness status tests explicitly assert missing-information precedence and preserve the underlying concern. These corrected audit-oracle mistakes are not hidden baseline fixes.

## Instrumentation and gaps

Native `NODE_V8_COVERAGE` around Vitest captured tooling, not application modules; it is not a usable application coverage report. A separate existing-Vite/source-map/V8 harness now maps execution back to source: `scripts/audit-coverage.mjs` and `audit-coverage-entry.ts`. It observed **617 function records, 581 executed and 36 unexecuted**, saved in [source-coverage-summary.json](evidence/source-coverage-summary.json). This is **only that standalone deterministic harness**, not suite-wide function/statement/branch/browser coverage or a correctness percentage.

Examples unexecuted by that harness include some error callbacks, `DatasetError`, chart failure/gap paths and `analysisHistogram`. Other unit/browser cases cover several separately; unexecuted in this harness does not mean globally untested. Exact whole-suite branch coverage remains unestablished. Remaining high-risk gaps include physical memory pressure, real assistive technology, actual OS/browser zoom, unusual third-party extensions, public host behavior and externally reviewed causal/educational interpretation. Broad snapshot counts and excessive mocks are not substituted for those checks.

## Reproduction

```sh
npm ci
npm run typecheck
npm run lint
npm run format:check
INSIGHTLAB_AUDIT_EVIDENCE=1 npm run test:unit
python3 scripts/audit-statistical-reference.py
node scripts/audit-coverage.mjs
npm run build
PLAYWRIGHT_JSON_OUTPUT_NAME=work/audit/final-browser-suite.json npm run test:e2e -- --reporter=list,json
npm run build:checks
PLAYWRIGHT_JSON_OUTPUT_NAME=work/audit/fixture-browser-suite.json npm run test:e2e:checks -- tests/e2e/foundation.spec.ts --reporter=list,json
npm run build
npm audit --json
npm ls --all --json
```

Reference regeneration needs the recorded Python/NumPy/SciPy environment; normal application tests use the committed JSON. Benchmark reproduction starts the normal build on loopback port 3002 and runs `node scripts/audit-performance.mjs` with no concurrent suite. Final command outcomes and environment: [verification.json](evidence/verification.json). Raw verbose tooling outputs stay under ignored `work/audit/`; compact reproducible evidence is committed. The initial supplementary route scan could observe a loading shell. Requiring the loaded `main h1` strengthens its synchronization; the final affected scan passes 3/3. No dependency/assertion safeguard was weakened.
