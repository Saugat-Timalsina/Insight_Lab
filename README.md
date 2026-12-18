# InsightLab

**Phase 10 local candidate: v0.2.0-beta.** Scoped readability and verification improvements respond to owner-relayed December 17 educator/stakeholder feedback. The live link below still describes v0.1.0-beta; this branch has not been published or deployed.

[Phase 10 report](docs/phase-10/PHASE_10_REPORT.md) · [testing evidence](docs/phase-10/FINAL_TEST_REPORT.md) · [independent numerical checks](docs/phase-10/STATISTICAL_VERIFICATION_REPORT.md) · [student verification guide](docs/phase-10/USER_VERIFICATION_GUIDE.md) · [before/after screenshots](docs/phase-10/UX_READABILITY_AUDIT.md).

For a local review, use `npm ci`, `npm run dev`, then open `/testing`, `/verify` and `/project-workflow`. These resources are linked from the existing six-module application; no data upload, analytics or backend was added.

**Think critically. Analyze confidently.**

An independent personal research and data-literacy portfolio project by **Saugat Timalsina**, developed with substantial AI assistance. Inspired by public DataJam resources, it was not commissioned by The DataJam and has no official affiliation or endorsement. The application's statistics, simulations and reasoning engines are deterministic; it is not an AI answer generator.

Repository: [Saugat-Timalsina/Insight_Lab](https://github.com/Saugat-Timalsina/Insight_Lab). **v0.1.0-beta source release.** Original code is Apache-2.0; original documentation is CC-BY-4.0; specifically listed synthetic data is CC0-1.0. See [exact scopes and provenance](LICENSE_SCOPE.md). [Live beta demonstration](https://insightlab-seven.vercel.app). No passing GitHub CI badge or educator approval is claimed.

![InsightLab landing page](docs/release/images/home-desktop.png)

## Educational problem and scope

Getting a chart or p-value is easier than explaining data quality, assumptions and limits. InsightLab makes those steps visible while keeping conclusions with the learner. Its intended audience is guided high-school/community-college/undergraduate exploration; suitability and learning benefit require external evaluation.

| Workspace            | Implemented behavior                                                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Dataset Doctor       | Local immutable CSV parsing/profiling, raw previews, missing/duplicate/type diagnostics                                                    |
| Visualization Studio | Scatter, histogram, bar, box, chronological line and correlation heatmap; numerical alternatives and local exports                         |
| Bias Explorer        | Eight seeded lessons on Simpson's paradox, sampling, confounding, causation, outliers, misleading charts, missingness and multiple testing |
| Statistics Lab       | Descriptive summaries, Pearson/Spearman, simple regression, Welch/paired t, one-way ANOVA, chi-square and supported intervals/effects      |
| Evidence Checker     | Explicit result bindings and 30 versioned structured rules, scoped findings and traceability                                               |
| Research Readiness   | Eight dimensions/24 criteria, contextual reviews, journal, presentation prompts and local reports/manifests                                |

## Architecture and stack

Next.js 16.5.1, React 19.3.1, strict TypeScript 6, Tailwind 4, Papa Parse, Recharts, Vitest and Playwright. Exact versions are pinned in package.json/package-lock.json. Workers own raw/derived data; pure libraries compute statistics, transformations and rules; root contexts retain bounded immutable evidence and learner state during client navigation.

```mermaid
flowchart LR
  files[Local synthetic/public CSV] --> worker[Dataset worker]
  worker --> UI[Doctor / Studio / Statistics UI]
  UI <--> stats[Statistics worker]
  UI --> evidence[Evidence Checker]
  evidence --> readiness[Research Readiness]
  readiness --> download[Explicit local reports]
  bias[Separate seeded Bias worker] --> lesson[Conceptual learning]
```

[Eight implemented architecture diagrams](docs/release/ARCHITECTURE_DIAGRAMS.md) · [source architecture](docs/ARCHITECTURE.md) · [methods and limitations](docs/STATISTICS_LAB.md).

## Install and run locally

Use Node **24.22.0** and npm **11.19.1**. After authorized distribution, from the repository root:

```sh
npm ci
npm run dev
```

Open [localhost](http://127.0.0.1:3000). No keys, accounts, database or AI API are needed. Production preview: `npm run build`, then `npm run start`. Both bind to loopback; this is not a public deployment command.

CSV limits: **5 MiB, 20,000 data rows, 100 columns**, 10,000 UTF-16 code units/cell and 256/header. UTF-8 comma-separated CSV only. Source values are preserved; no automatic imputation/deletion/coercion. Reject/cancel retains the accepted dataset; refresh/close loses unsaved state.

## Example research workflow

Load a bundled fictional example or the [original synthetic shade CSV](docs/release/demo-data/original-synthetic-shade.csv). Inspect missingness/repeated records in Doctor; choose a scatter and units; run Pearson with explicit design assumptions; bind its exact revision to a sample-only claim; evaluate findings; link current outputs in Readiness and write your own investigation/reflection before exporting. Change a setting to inspect stale state.

The isolated shade project in Readiness is a **separate demonstration workspace**. Bias lessons remain conceptual simulations; neither silently supplies empirical evidence to your accepted source. [Five-minute demo/storyboard](docs/release/DEMONSTRATION_SCRIPT.md).

![Isolated original synthetic research project](docs/release/images/isolated-project-desktop.png)

[Mobile view](docs/release/images/isolated-project-mobile.png) · [dated module screenshots](docs/audit/ACCESSIBILITY_AUDIT.md). These are synthetic engineering demonstrations, not student sessions.

## Privacy and methodological boundaries

No dataset upload endpoint, accounts, analytics, tracking, learner AI service or browser persistence. Files/headers/rows/names and learner text stay in browser memory. Vercel serves the demonstration and can receive IP/request metadata for page and asset requests. Intentional downloads can contain private text/labels/aggregates. Clear releases application references, not forensic erasure or deletion of downloaded files.

Missing/invalid inclusion, pairing, Type7 quartiles, display samples and unsupported inference are explicit. Study-design/source assertions are not independently verified. Association is not causation; p-values are not hypothesis probabilities; ANOVA is not a pairwise comparison; review counts are not validity scores. A manifest needs authorized original data/settings/source to reproduce computation. [Privacy architecture](docs/PRIVACY_AND_SECURITY.md) · [statistical contracts](docs/STATISTICAL_METHODS.md).

## Verification and audit status

Hosted verification on 2026-12-11: Vercel Hobby build passed; all ten public routes and the six-module synthetic workflow passed. HTTPS/security headers, true 404s, local PNG/JSON exports and served license-text hashes passed. The 48-row synthetic canary was absent from 51 browser requests; no external requests, cookies, browser persistence, CSP violations or page errors were observed. These are bounded smoke results, not a repeat audit or educational certification.

Phase 8 independently reproduced the baseline, fixed eight findings, and recorded **718 unit passes, 252 browser passes /3 intentional fixture skips**, 283 new scalar reference comparisons within tolerance, all 30 rules/all 24 criteria reviewed. Phase 9A adds production-header/static-host checks; current commands/results are recorded in the [release report](docs/release/PHASE_9A_REPORT.md). CI is available by manual dispatch and has **not run on GitHub**. Source publication does not automatically repeat the completed audit.

```sh
npm run typecheck
npm run lint
npm run format:check
npm run test:unit
npm run build
npm run test:e2e
node scripts/check-documentation-links.mjs
```

Playwright uses production port 3100 and Chromium/Firefox/WebKit; install engines with `npx playwright install chromium firefox webkit` if absent. [Full audit](docs/audit/PHASE_8_AUDIT_REPORT.md), [test quality](docs/audit/TEST_QUALITY_AUDIT.md), [measured performance](docs/audit/PERFORMANCE_AUDIT.md). Tests and zero reported advisories do not certify security, scientific validity or educational effectiveness.

## Release, attribution and contribution status

**Development is scoped to the authorized Phase 10 UX/documentation/verification work.** The owner authorized publication of the cleared source release. Hosting and binary-artifact notices, public-host controls and external review remain separate requirements in the [release register](docs/release/RELEASE_REQUIREMENTS.md). Limited native Safari 26.5 demo/preview/magnification checks do not replace VoiceOver, native uploads/downloads or physical classroom/mobile testing. No educator, institutional adoption or learning-effectiveness validation has occurred.

[Apache-2.0 license](LICENSE) · [license scopes and provenance](LICENSE_SCOPE.md) · [third-party notices](THIRD_PARTY_NOTICES.md) · [contributing](CONTRIBUTING.md) · [security policy](SECURITY.md) · [changelog](CHANGELOG.md). System fonts and original SVG assets are used. Academic submission requires explicit instructor permission for AI-assisted development.

Next proposed scope: device/AT and expert/educator review, then a separately authorized supervised synthetic-data pilot. [Roadmap](docs/ROADMAP.md) · [review packet](docs/release/EDUCATOR_REVIEW_PACKET.md) · [pilot plan](docs/release/SUPERVISED_PILOT_PLAN.md) · [portfolio case study](docs/release/PORTFOLIO_CASE_STUDY.md) · [source-based mastery guide](docs/release/TECHNICAL_MASTERY_GUIDE.md). No push, deployment, outreach or participant recruitment is authorized by this README.

## Sanitized distribution candidate

This public source tree is a sanitized snapshot of private development baseline `30192b1`, not the original development history. The complete original history remains private. Machine-specific paths are replaced with neutral placeholders; private audit diagnostics, original evidence seals and history-identity reports are withheld. [Redaction record](docs/release/PUBLICATION_REDACTIONS.md). Historical phase reports retain their original dated scope.

Source publication and the scoped licenses were authorized by the owner on 2026-12-11. Third-party notices retain their original terms. The owner separately authorized the Vercel Hobby portfolio demonstration; device/assistive-technology and educator validation remain open. No paid services or participant recruitment are authorized. Voluntary listing by an educational organization would not imply official endorsement.
