# Third-party notices and distribution inventory

Prepared for the intended [InsightLab repository](https://github.com/Saugat-Timalsina/Insight_Lab). This file preserves upstream terms. Original-material licenses are specified in [LICENSE_SCOPE.md](LICENSE_SCOPE.md); they do not replace these upstream terms.

## Direct dependencies

| Component              | Version | Declared license | Installed license text                                                                                               |
| ---------------------- | ------- | ---------------- | -------------------------------------------------------------------------------------------------------------------- |
| next                   | 16.5.1  | MIT              | [text](docs/release/third-party/ee765244e2d59f5234d4.txt)                                                            |
| react                  | 19.3.1  | MIT              | [text](docs/release/third-party/da6d3703ed11cbe42bd2.txt)                                                            |
| react-dom              | 19.3.1  | MIT              | [text](docs/release/third-party/da6d3703ed11cbe42bd2.txt)                                                            |
| papaparse              | 5.7.1   | MIT              | [text](docs/release/third-party/99aa68e4b42758b09828.txt)                                                            |
| recharts               | 3.11.3  | MIT              | [text](docs/release/third-party/2d3aa48a8d1d3b930936.txt)                                                            |
| react-is               | 19.3.1  | MIT              | [text](docs/release/third-party/da6d3703ed11cbe42bd2.txt)                                                            |
| simple-statistics      | 8.0.0   | ISC              | [text](docs/release/third-party/63b5b6a85bc21476ebee.txt)                                                            |
| @tailwindcss/postcss   | 4.3.5   | MIT              | [text](docs/release/third-party/60e0b68c0f35c078eef3.txt)                                                            |
| tailwindcss            | 4.3.5   | MIT              | [text](docs/release/third-party/60e0b68c0f35c078eef3.txt)                                                            |
| postcss                | 8.5.34  | MIT              | [text](docs/release/third-party/5be1f3465bba68a62677.txt)                                                            |
| typescript             | 6.0.3   | Apache-2.0       | [text](docs/release/third-party/a7d00bfd54525bc694b6.txt)                                                            |
| eslint                 | 9.39.5  | MIT              | [text](docs/release/third-party/3b6be04f862a077a4b97.txt)                                                            |
| eslint-config-next     | 16.5.1  | MIT              | [text](docs/release/third-party/ee765244e2d59f5234d4.txt)                                                            |
| eslint-config-prettier | 10.2.0  | MIT              | [text](docs/release/third-party/607754a0e9fd71662876.txt)                                                            |
| prettier               | 3.10.2  | MIT              | [text](docs/release/third-party/b0f2417199889f1c0d28.txt)                                                            |
| vitest                 | 5.1.2   | MIT              | [text](docs/release/third-party/7f3ddf93a2280ef07bdd.txt)                                                            |
| vite                   | 8.4.2   | MIT              | [text](docs/release/third-party/08e33b877348f46a9214.txt)                                                            |
| @playwright/test       | 1.65.2  | Apache-2.0       | [text](docs/release/third-party/45873d00a0dd243596de.txt), [text](docs/release/third-party/6d602191187b35b9b01d.txt) |
| @axe-core/playwright   | 4.14.1  | MPL-2.0          | [text](docs/release/third-party/812e9d96e900a093ae4d.txt)                                                            |
| @types/node            | 24.19.4 | MIT              | [text](docs/release/third-party/c2cfccb812fe482101a8.txt)                                                            |
| @types/react           | 19.3.3  | MIT              | [text](docs/release/third-party/c2cfccb812fe482101a8.txt)                                                            |
| @types/react-dom       | 19.3.0  | MIT              | [text](docs/release/third-party/c2cfccb812fe482101a8.txt)                                                            |
| @types/papaparse       | 5.5.2   | MIT              | [text](docs/release/third-party/c2cfccb812fe482101a8.txt)                                                            |

## Transitive and platform-specific components

The [complete locked inventory](docs/release/evidence/dependency-licenses.json) covers runtime, development, peer and optional-platform entries. Each entry records installed license texts where available. Preserve the actual copyright, permission, disclaimer and NOTICE texts when distributing included components. The deduplicated files preserve upstream bytes verbatim, including line endings/trailing spaces; a scoped .gitattributes rule preserves those legal texts while authored code/docs retain normal whitespace checks. They are not project ownership claims. No dependency source was modified. Source installation from npm and shipping a bundled browser/server/container artifact have different inclusion boundaries.

Native Sharp/libvips packages contain additional libraries beyond their top-level SPDX labels. Their installed README lists LGPL, MPL, BSD-like, zlib/IJG and other components; retain its [component table](docs/release/third-party/NATIVE_COMPONENTS.md). The package lacks a top-level license file here. Before distributing binaries, identify their exact versions, corresponding source/relinking obligations and complete notices from upstream. This packet is not a completed native-binary legal clearance. Linux CI/deployment artifacts must be inventoried on Linux.

caniuse-lite data is CC-BY-4.0 (Browserslist/caniuse project contributors; upstream https://github.com/browserslist/caniuse-lite). Credit, license and change indications apply if that data is distributed. The inventory links its installed full license; no data modifications by InsightLab are asserted. MPL components such as Lightning CSS require their applicable source/license notices if redistributed; no application-wide copyleft conclusion follows from the label alone.

## Application assets and educational sources

System font stacks (Arial/Helvetica/system monospace) are referenced; no font binary is bundled. Local SVG icons, brand illustration and diagrams are repo-authored code; no imported icon/font/image pack was found. Repository history, construction records and the owner's independent-project authorization support original-material provenance; substantial AI assistance is disclosed. File presence alone is not authorship proof. Screenshots depict original synthetic fixtures and this application.

Three bundled CSVs have original-construction codebooks under public/datasets and are CC0-1.0 within the explicit data scope. The isolated shade project is a formula-generated demo. Mathematical references and DataJam links are citations, not redistributed course PDFs, endorsements or an official rubric. Do not copy linked teaching materials or logos into a release without permission. Current season/rubric remains unverified. See [license review](docs/release/LICENSE_REVIEW.md) for the source/binary distribution boundary.
