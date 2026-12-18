# UX and readability audit

December 18, 2026. Response to owner-relayed stakeholder feedback received December 17. This is an engineering/visual review, not a teacher/student usability study or proof of learning benefit.

The baseline uses a 16px body but frequently overrides tool instructions/labels to 12-15px. Large repeated introductions, a permanent accepted-data upload panel, multiple recommendation cards and tall Bias lesson buttons compete with the task. Existing native disclosures already work; they were extended rather than replaced by a new UI framework. The teal/navy palette and source data/analysis architecture are retained.

All six modules now provide a next action and contextual verification link. Results jumps appear where a real target exists. Essential counts, exclusions, design gates, unavailable states, warnings and interpretation remain visible; optional definitions, recommendations, goals and equations expand on request. See [exact changes](UX_CHANGELOG.md).

A loaded synthetic 48-row session is used consistently for before/after captures at 1440×1000 and 390×1000. Files are native Chromium screenshots, not reconstructed mockups. Four additional public pages are captured at each size, for 40 comparison images total. Twelve additional module images cover 320px/768px and twelve resource images cover all four widths: 64 native PNGs in total. [Visual evidence](evidence/visual-review.json) records dimensions, SHA-256 hashes, scoped font arrays and document-overflow measurements. No visible-word or readability score is claimed.

## Six-module before/after evidence

| Workspace            | Before desktop                                             | After desktop                                            | Before mobile                                            | After mobile                                           |
| -------------------- | ---------------------------------------------------------- | -------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------ |
| Dataset Doctor       | [before 1440](images/before/dataset-doctor-1440.png)       | [after 1440](images/after/dataset-doctor-1440.png)       | [before 390](images/before/dataset-doctor-390.png)       | [after 390](images/after/dataset-doctor-390.png)       |
| Visualization Studio | [before 1440](images/before/visualization-studio-1440.png) | [after 1440](images/after/visualization-studio-1440.png) | [before 390](images/before/visualization-studio-390.png) | [after 390](images/after/visualization-studio-390.png) |
| Statistics Lab       | [before 1440](images/before/statistics-lab-1440.png)       | [after 1440](images/after/statistics-lab-1440.png)       | [before 390](images/before/statistics-lab-390.png)       | [after 390](images/after/statistics-lab-390.png)       |
| Evidence Checker     | [before 1440](images/before/evidence-checker-1440.png)     | [after 1440](images/after/evidence-checker-1440.png)     | [before 390](images/before/evidence-checker-390.png)     | [after 390](images/after/evidence-checker-390.png)     |
| Bias Explorer        | [before 1440](images/before/bias-explorer-1440.png)        | [after 1440](images/after/bias-explorer-1440.png)        | [before 390](images/before/bias-explorer-390.png)        | [after 390](images/after/bias-explorer-390.png)        |
| Research Readiness   | [before 1440](images/before/research-readiness-1440.png)   | [after 1440](images/after/research-readiness-1440.png)   | [before 390](images/before/research-readiness-390.png)   | [after 390](images/after/research-readiness-390.png)   |

## Additional responsive and resource views

| Workspace            | 320px                                                 | 768px                                                 |
| -------------------- | ----------------------------------------------------- | ----------------------------------------------------- |
| Dataset Doctor       | [320](images/responsive/dataset-doctor-320.png)       | [768](images/responsive/dataset-doctor-768.png)       |
| Visualization Studio | [320](images/responsive/visualization-studio-320.png) | [768](images/responsive/visualization-studio-768.png) |
| Statistics Lab       | [320](images/responsive/statistics-lab-320.png)       | [768](images/responsive/statistics-lab-768.png)       |
| Evidence Checker     | [320](images/responsive/evidence-checker-320.png)     | [768](images/responsive/evidence-checker-768.png)     |
| Bias Explorer        | [320](images/responsive/bias-explorer-320.png)        | [768](images/responsive/bias-explorer-768.png)        |
| Research Readiness   | [320](images/responsive/research-readiness-320.png)   | [768](images/responsive/research-readiness-768.png)   |

| New resource        | 320px                                            | 390px                                            | 768px                                            | 1440px                                             |
| ------------------- | ------------------------------------------------ | ------------------------------------------------ | ------------------------------------------------ | -------------------------------------------------- |
| Testing             | [320](images/resources/testing-320.png)          | [390](images/resources/testing-390.png)          | [768](images/resources/testing-768.png)          | [1440](images/resources/testing-1440.png)          |
| Verify Your Results | [320](images/resources/verify-320.png)           | [390](images/resources/verify-390.png)           | [768](images/resources/verify-768.png)           | [1440](images/resources/verify-1440.png)           |
| Student Workflow    | [320](images/resources/project-workflow-320.png) | [390](images/resources/project-workflow-390.png) | [768](images/resources/project-workflow-768.png) | [1440](images/resources/project-workflow-1440.png) |

Home, About, Documentation and Privacy were also reviewed at desktop/mobile widths. Their existing purpose and privacy explanations remain; Documentation now links the three resources. Module instructions/forms measured 16px in the captured states, with secondary labels around 14px. Static public-page typography has its existing responsive scale. No page-wide overflow was observed in the measured states. Existing chart/table regions can scroll independently.

The final comparison shows a shorter accepted-data chooser in Doctor, fewer permanently visible recommendation panels in Studio/Statistics, compact Bias lesson choices and a concrete next action replacing repeated generic introductions. At narrow widths, larger text and explicit next/verification links can still increase the first-screen height. Result jumps and progressive disclosure reduce navigation effort without hiding the study-design gates. These observations are engineering judgments requiring educator usability review.

## Observed and corrected regressions

The new 320px checks caught a no-wrap metadata badge enlarged beyond its container. It now wraps; document-level overflow was not hidden. Existing labeled table/chart scroll regions remain intentional. The original Doctor keyboard check also caught new guidance links ahead of initial file selection; the initial file picker remains the first task control after Skip to content. A replacement chooser collapses only after acceptance, with progress, errors, cancellation, restart/reset and privacy notices outside it.

Navigation assertions now wait for the destination's exact title instead of a generic h1 from the outgoing route. New resource tests use the repository's existing WebKit Alt+Tab behavior for link focus and preserve all focus assertions. An ambiguous new test link selector was replaced with its actual accessible name. No accessibility assertion was removed.

## Limits

Chromium/Firefox/WebKit automated checks and agent keyboard/visual inspection do not establish WCAG conformance, cognitive readability or human understanding. Actual VoiceOver/NVDA/JAWS, real Safari/mobile/touch devices, low-end hardware, browser/text-only zoom and educator usability remain open. CSS viewports approximate reflow, not real devices or measured zoom. Essential secondary metadata remains smaller than body copy; this is a consistent responsive scale, not a mechanical rule that every glyph must be 16px.
