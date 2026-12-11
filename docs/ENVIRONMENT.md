# Environment readiness

Inspected on **2026-12-08 (America/New_York)** using read-only local commands. These are observations from this agent session's PATH, not a guarantee that every Terminal shell resolves the same executables.

## Observed tools

| Tool                          | Observed version or state                          | Interpretation                                            |
| ----------------------------- | -------------------------------------------------- | --------------------------------------------------------- |
| macOS                         | 26.5.1, build 25F80                                | Apple Silicon host                                        |
| Architecture                  | arm64                                              | Prefer native Node/tool binaries                          |
| Node.js                       | v24.22.0, /usr/local/bin/node                      | Compatible with the reviewed direct package engine ranges |
| npm                           | 11.19.1, /usr/local/bin/npm                        | Selected package manager for reproducibility              |
| Python                        | 3.9.6, /usr/bin/python3                            | Available for inspection; not an MVP runtime dependency   |
| Git                           | 2.50.1 (Apple Git-155), /usr/bin/git               | Repository initialization succeeded                       |
| Apple command-line tools      | /Library/Developer/CommandLineTools                | Present; Xcode GUI is not required                        |
| Corepack                      | 0.36.0                                             | Present, not required                                     |
| pnpm                          | 11.25.0 via Codex runtime fallback                 | Available in this session; project will use npm           |
| Yarn, Bun, Homebrew, code CLI | Not found on session PATH                          | Not required; GUI editors may still be installed          |
| Poppler pdftoppm/pdfinfo      | Available via bundled Codex runtime                | Used for public guidebook review; not an app dependency   |
| Python PDF packages           | pypdf, pdfplumber, PyMuPDF absent in system Python | No installation needed; Poppler provided PDF rendering    |

Git user.name and user.email are configured; their values were not printed or changed. No global configuration, package installation, system upgrade, or existing repository edit was performed.

## Workspace isolation

The target did not exist and was not a symlink. Created `<REPOSITORY_ROOT>`, then initialized its own local Git repository on branch `main`.

The existing parent Git root is `<LOCAL_USER_DIR>/Desktop`. InsightLab's explicit local `.git` prevents Git commands run inside it from selecting that parent. The parent repository was inspected read-only; its ignore rules were not changed. The new directory may appear as untracked there.

## Readiness conclusion

Ready for Phase 1 **after review**, with Node 24 retained as an LTS line rather than changing system tools unnecessarily. Official [Node release status](https://nodejs.org/en/about/previous-releases) lists 24 as LTS; [Next.js installation](https://nextjs.org/docs/app/getting-started/installation) requires at least Node 20.9 (both accessed 2026-12-08). Vitest's reviewed version imposes a higher effective minimum, met by this Node version.

Python 3.9 is not the planned future FastAPI/Pandas environment. If that roadmap becomes necessary, choose a then-supported Python version in an isolated environment; do not change Apple's system Python.

The sandboxed registry request failed with DNS/network restrictions. A permitted external read succeeded. This establishes registry access for this session, not that a future terminal install, native build, browser download, or proxy configuration will work.

## Not verified at the end of Phase 0

No npm install, npm ci, Next build, package-resolution dry run, vulnerability audit, development server, Playwright browser installation, Safari test, or performance benchmark has run. Registry compatibility is a planning check, not a successful installation claim.

## Phase 1 readiness update (2026-12-08)

npm install and a clean npm ci succeeded in this project. Exact dependency pins and a lockfile are now present. Production builds, strict type/lint/format checks, 12 unit tests, and three-engine browser suites were executed. Browser engines were installed via the local Playwright dependency. See [Phase 1 report](PHASE_1_REPORT.md).

The development launch command is npm run dev; it binds to 127.0.0.1:3000 and disables Next telemetry. Tests bind their own production server to 127.0.0.1:3100. No global tool upgrade or parent-repository change was made. The Phase 0 "not verified" list above records the historical state, superseded only by the checks explicitly listed here.
