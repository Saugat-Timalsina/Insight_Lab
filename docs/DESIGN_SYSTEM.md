# Design system

## Phase 3 Visualization Studio

The existing navy/teal system now supports a question-led recommendation panel, deliberate configuration sidebar and chart/table/interpretation sequence. A single applied chart stays visible while settings are drafted, with exports disabled until built. Count labels distinguish source rows, eligible rows, missing/invalid/filtered rows, marks and aggregate contributors. Sampling is visibly disclosed beside the canvas.

Recharts handles scatter/bar/line primitives with animation disabled; custom SVG handles histogram boundaries, box whiskers and signed heatmap cells. Scatter symbols, line dash patterns, numeric labels and exact inspectable tables carry meaning beyond color. Dense category/group/matrix charts scroll in labeled focusable regions rather than squeezing labels. Mobile controls stack, while chart/table overflow stays internal. Native keyboard controls, meaningful focus and full variable names in tables/methodology complement shortened visual tick labels.

## Phase 2 Dataset Doctor

The existing navy/teal tokens now support a readable sequential workspace: ingestion, four overview metrics, searchable column list with native completeness meters, selected-column inspector, source preview, then dataset diagnostics and next steps. Charts have exact table alternatives, explicit denominators and no score. Numeric raw frequencies use a disclosure to reduce clutter; category bars use the same 0–100% nonmissing denominator on every page.

Named sections declare region roles explicitly. This preserves their intended landmarks and avoids Firefox 159's native crash in axe's implicit-role resolution on dynamic sections. No scanner rules are disabled. Loaded views are checked at 1440, 768, 390 and 320 CSS pixels across three engines, plus file-input keyboard and focus journeys. Real assistive-technology testing is still outstanding.

Version 0.1, 2026-12-08. **Phase 1 design implemented.** Phase 0 proposed tokens remain below for decision history; the implementation update records refinements.

## Identity and tone

InsightLab: Think critically. Analyze confidently.

Use a modern academic/scientific aesthetic: deep navy navigation and headings, teal actions, white content surfaces, restrained neutral backgrounds, generous space, and clear analytical tables. Use the original InsightLab wordmark as text initially. Do not reuse DataJam marks or imply a partnership.

Prefer explanations such as “These values are unusual under the IQR rule. Could they be valid measurements?” Avoid “Bad data detected,” “Your research is valid,” and invented success metrics. Guidance should ask students to interpret evidence, not supply conclusions.

## Proposed tokens

| Role             | Value   | Use                                     |
| ---------------- | ------- | --------------------------------------- |
| Brand navy       | #0B1F33 | Header, headings, selected regions      |
| Action teal      | #0F766E | Primary actions, underlined links       |
| Ink              | #0F172A | Body text                               |
| Secondary text   | #475569 | Supporting explanations                 |
| Canvas           | #F8FAFC | Main background                         |
| Surface          | #FFFFFF | Content panels                          |
| Control boundary | #64748B | Boundaries necessary to identify inputs |
| Focus            | #1D4ED8 | Visible focus with offset               |
| Caution text     | #92400E | Warnings on a white surface             |

Computed solid-color contrast pairs: navy/white 16.69:1, teal/white 5.47:1, ink/canvas 17.06:1, secondary/white 7.58:1, control boundary/white 4.76:1, focus/white 6.70:1, caution/white 7.09:1. Calculated from relative luminance during Phase 0; these are token-pair checks, not a rendered UI accessibility audit. Transparency, hover states, charts, and dark surfaces require separate measurement.

Target ordinary text contrast >=4.5:1 and meaningful control/graphic contrast >=3:1 against adjacent colors. Sources accessed 2026-12-08: [W3C text contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html).

## Typography and geometry

Use the local system sans-serif stack initially; a carefully licensed self-hosted font can be considered later. No third-party font calls. Use monospace only for code/column identifiers, and tabular numerals for metric alignment.

Body: 16 px minimum, line-height around 1.6. Supporting text: 14 px sparingly. Headings: a restrained 20/24/32/44 px scale with responsive sizing. Reading width around 65-75 characters. Base spacing: 4 px, using 8/12/16/24/32/48/64 px steps. Content max-width around 1200 px; reading sections narrower. Corners 8-12 px, subtle borders, minimal shadows.

## Layout and interaction

Desktop: clear top navigation, descriptive page header, primary workspace, and contextual guidance. Mobile: stacked controls, a real menu button with expanded state and Escape support, large touch targets, and charts with sensible minimum sizes. Tables scroll within labeled regions without making the whole page overflow.

Component inventory for Phase 1: Button/Link, labeled Select/Input, FieldError, Alert, Disclosure, ProgressStatus, EmptyState, DataTable frame, ChartFrame, EducationalNote, and SiteNavigation. Prefer native HTML before adding a UI dependency.

Use semantic landmarks, one main region, logical headings, a skip link, visible focus, and clear current-page indication. Use buttons for actions and links for navigation. All labels must remain visible. Connect errors to fields; announce progress through a throttled live region. Restore focus after menus/dialogs and canceled operations.

Motion: short opacity or position transitions only when useful, approximately 120-180 ms; honor prefers-reduced-motion. Never animate every data point or require motion to understand results.

## Chart semantics

Use units and clear axis labels; let students edit labels without injecting HTML. Distinguish zero values from missing observations. Bars start at zero. Cropped numeric axes, where justified for scatter/line charts, must be explicit. Heatmaps need a labeled diverging scale centered at zero and show unavailable values distinctly.

Provide a caption with view policy, eligible/excluded n, and a table alternative. Never make hover the only way to inspect data. Use shape/pattern/direct labels along with color. Avoid rainbow palettes and 3D effects. Do not infer causation from an upward slope.

## Theme and browser scope

Light mode first. Dark mode is optional only after all states and charts can be verified; no dead theme toggle. Tailwind 4's documented core browser baseline includes Chrome 111, Safari 16.4, and Firefox 128 ([compatibility](https://tailwindcss.com/docs/compatibility), accessed 2026-12-08). Confirm actual classroom devices before promising support; Next's own baseline alone is insufficient.

## Review gate

Phase 1 must demonstrate real navigation, landing content, responsive layouts, empty/error/loading components, token use, keyboard operation, and no fabricated data. Visual design review and VoiceOver testing remain future work.

## Phase 1 implementation (2026-12-08)

Implemented original scatter-mark logo/favicon, local system typography, semantic component styles through Tailwind/PostCSS, responsive module directory, original labeled SVG concept illustration, and consistent outline icons. The public illustration is not an interactive analysis.

Actual secondary tokens refine the Phase 0 proposal: ink #142B3A, muted #52616B, paper #FAFBF9, and line #DCE3E2. Navy #0B1F33, teal #0F766E, and focus #1D4ED8 remain. Do not treat decorative pale borders as input-identification boundaries.

The hero uses a responsive approximately 42-74 px scale, with page headings approximately 42-64 px. Light mode is implemented; there is no unimplemented theme toggle. CSS honors prefers-reduced-motion. Menu disclosure and skip-link operation were browser-tested.

Rendered home, module, and documentation views were checked at desktop/mobile; a mobile headline break defect was corrected. Automated axe scans at 1440/768/390/320 CSS px found no violations on the selected pages. No manual VoiceOver or full accessibility-conformance claim is made. Manual browser zoom/assistive-technology review remains outstanding.
