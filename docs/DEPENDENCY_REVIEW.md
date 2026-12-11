# Dependency review

## Phase 8 installed-tree review (2026-12-10)

Clean npm ci, npm ls and fresh npm audit succeed with zero known advisories. Manifest/lock unchanged; no new dependency or major migration. React 19.3.1 /Next 16.5.1 are checked against primary React/Next advisory ranges, including framework-vendored RSC caveats. ESLint 9 support warning is development-tool maintenance; optional fsevents install script remains unapproved. Runtime license inventory and owner distribution/notices condition are in the [audit](audit/SECURITY_AND_PRIVACY_AUDIT.md). Earlier registry/installation records below are historical.

Access date: **2026-12-08**. Phase 0 metadata review; see the Phase 1 actual-installation update below.

Read public npm registry `latest` metadata and selected stable-version metadata, including engine and peer ranges. The [machine-readable snapshot](dependency-snapshot.json) records the initial direct-package responses. These are observed registry tags, not inferred from model memory. Recheck at installation time.

## Observed versions and recommended baseline

| Package                            | Registry latest observed | Proposed version                            | Reason                                                   |
| ---------------------------------- | ------------------------ | ------------------------------------------- | -------------------------------------------------------- |
| next / create-next-app             | 16.5.1                   | 16.5.1                                      | App Router; scaffold CLI is optional                     |
| react / react-dom                  | 19.3.1                   | 19.3.1                                      | Matching pair accepted by Next and Recharts              |
| typescript                         | 7.0.2                    | **6.0.3**                                   | Latest stable below the lint configuration's upper bound |
| tailwindcss / @tailwindcss/postcss | 4.3.5                    | 4.3.5                                       | Matching major and patch                                 |
| papaparse                          | 5.7.1                    | 5.7.1                                       | Local-file CSV parser                                    |
| @types/papaparse                   | 5.5.2                    | 5.5.2, subject to compile check             | Type definitions trail runtime; verify APIs used         |
| recharts                           | 3.11.3                   | 3.11.3, pending chart spike                 | React-compatible interactive SVG charts                  |
| simple-statistics                  | 8.0.0                    | 8.0.0, behind validated adapters            | Avoid hand-writing advanced methods                      |
| vitest / @vitest/coverage-v8       | 5.1.2                    | 5.1.2                                       | Keep runner and coverage adapter identical               |
| @playwright/test                   | 1.65.2                   | 1.65.2                                      | Browser workflows                                        |
| eslint                             | 10.16.0                  | **9.39.5**                                  | React/import/accessibility plugin ranges still stop at 9 |
| eslint-config-next                 | 16.5.1                   | 16.5.1                                      | Match Next                                               |
| prettier                           | 3.10.2                   | 3.10.2                                      | Formatting                                               |
| eslint-config-prettier             | 10.2.0                   | 10.2.0                                      | Disable conflicting lint formatting rules                |
| @axe-core/playwright               | 4.14.1                   | 4.14.1, when accessibility checks are added | Automated browser accessibility checks                   |

Selected supporting versions: react-is 19.3.1, @types/react 19.3.3, @types/react-dom 19.3.0, and @types/node **24.19.4** for the installed Node major (latest Node types were 26.6.11). Vite 8.4.2 was observed as a Vitest-compatible candidate; add/configure it only as needed by the test setup.

## Compatibility findings

1. Next 16.5.1 accepts React 19 and Node >=20.9.0. React DOM 19.3.1 requires React ^19.3.1. Recharts accepts React/React DOM 19 and requires compatible react-is and React types.
2. eslint-config-next 16.5.1 declares TypeScript >=4.8.4 <6.1.0. Its typescript-eslint dependency family also has that upper bound. **Do not combine the latest TypeScript 7.0.2 with this baseline.**
3. ESLint 10 is outside the observed peer ranges of eslint-plugin-react 7.37.5, eslint-plugin-import 2.32.0, and eslint-plugin-jsx-a11y 6.10.2. ESLint 9.39.5 fits those ranges and eslint-config-next's >=9 requirement. Do not force resolution.
4. Vitest 5.1.2 accepts Node ^22.12.0, ^24.0.0, or >=26.0.0. Node 24.22.0 qualifies. Its Vite range includes ^8.0.0. Playwright requires Node >=20; the axe adapter requires >=22.12.
5. TypeScript 6 may need updated compiler options compared with older templates. Verify real type-checking and Next lint integration in Phase 1; engine and peer declarations do not guarantee behavior.
6. simple-statistics' quantile convention must not be assumed to match InsightLab's Type 7 contract. Validate or implement a small adapter; never silently inherit a different definition.

## Primary metadata endpoints

Initial results: [Next](https://registry.npmjs.org/next/latest), [React](https://registry.npmjs.org/react/latest), [TypeScript latest](https://registry.npmjs.org/typescript/latest), [TypeScript 6.0.3](https://registry.npmjs.org/typescript/6.0.3), [Next ESLint config](https://registry.npmjs.org/eslint-config-next/16.5.1), [ESLint 9.39.5](https://registry.npmjs.org/eslint/9.39.5), [React lint plugin](https://registry.npmjs.org/eslint-plugin-react/latest), [import lint plugin](https://registry.npmjs.org/eslint-plugin-import/latest), [accessibility lint plugin](https://registry.npmjs.org/eslint-plugin-jsx-a11y/latest), [TypeScript parser](https://registry.npmjs.org/@typescript-eslint%2Fparser/latest), [Node 24 types](https://registry.npmjs.org/@types%2Fnode/24.19.4). Other direct endpoints are in the JSON snapshot.

## Phase 1 installation gate

After project review, requery exact versions and security notices, choose mutually compatible patches, write exact direct dependency versions, generate and commit package-lock.json, inspect the actual dependency tree, and run build/lint/type checks. Do not use prereleases, --force, --legacy-peer-deps, or unbounded @latest installs.

Use one package manager. Install only Phase 1 needs; parser, charts, statistics, and full test adapters can be added in their implementing phases. No AI API, authentication, database, paid UI kit, or external analytics package is justified.

No full transitive-resolution check, lockfile validation, audit, license audit, or runtime compatibility test has been performed. The package licenses seen in registry metadata are preliminary information, not a legal or supply-chain review.

## Phase 1 actual installation (2026-12-08)

The proposed versions were rechecked against public npm metadata; no Phase 0 competitor research was repeated. Compatible exact versions were installed without force/legacy-peer-deps. package-lock.json uses lockfile version 3. A clean npm ci succeeded; npm ls --all exited 0 with no problems. All direct installed versions match their pins; see [installed evidence](installed-dependencies.json).

Next/React/TypeScript/Tailwind, Papa Parse, Recharts, simple-statistics, Vitest, and Playwright passed actual compile/runtime checks within the foundation scope. @vitest/coverage-v8 was not installed because coverage reporting is not needed yet. The scaffold generator was not installed or used. PostCSS 8.5.34 and Vite 8.4.2 are explicit tooling dependencies.

npm audit reported zero known vulnerabilities. npm warns that ESLint 9.39.5 is unsupported; the latest major still conflicts with relevant plugin peer ranges. Preserve the compatible pin and track an upstream-compatible migration. npm ci also reported an unapproved optional fsevents install script; no approval was granted, and build/tests passed with this warning. No global npm or Node upgrade was performed.

Registry/license metadata and zero audit findings are not a full supply-chain or license audit. Recheck security status before a future release.
