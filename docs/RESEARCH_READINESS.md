# Research Readiness — implementation and educational contract

Phase 7, 2026-12-10. Application 0.1.0; readiness/checklist/report/manifest 1.0. This is an original educational self-assessment, not a grade, certification, official competition rubric, institutional approval or automatic research conclusion. No educator or learning-effectiveness validation has occurred.

## Connected workflow

1. Dataset Doctor accepts one local CSV or an explicitly chosen bundled synthetic example. Inspect source-preserving types, missingness, duplicates and potential outliers.
2. Visualization Studio applies a chart; its actual configuration, variables, counts, educational notices and summary enter the existing eight-output evidence registry once per build.
3. Bias Explorer provides eight separate synthetic lessons. Lesson links aid reflection; neither opening nor completing one is empirical evidence for a research claim.
4. Statistics Lab applies a supported method; the existing engine supplies estimates, effect measures, confidence intervals, p-values where appropriate, assumptions, unavailable states and denominator counts. Readiness never reanalyses a research dataset.
5. Evidence Checker binds explicit output IDs, asks the student to confirm the structured meaning and computes its existing thirty rules. Phase 7 retains up to four actual applied evaluations in the existing provider. Demonstration evaluations are never published into research evidence.
6. Research Readiness edits shared question/population/design/source/measurement assertions, records project objectives/context/limitations and explicitly links the current dataset, exact question, selected chart/analysis and applied evaluation. Review eight dimensions, investigate findings, write a contextual journal and presentation responses, then generate local reports.

All six module routes are implemented. The obsolete generic informational route is removed. No dependencies were changed.

## Contracts and architecture

`src/types/readiness.ts` defines versioned project assertions, explicit context/output/evaluation bindings, student decisions, journal context/references, presentation scope, criterion definitions, computed assessment and deterministic actions. `lib/readiness/catalog.ts` contains the original criterion definitions; the UI and reports consume the same definitions. `engine.ts` is pure: it computes availability/currency and projects actual Evidence Checker findings, not statistical or new methodological rules. `report.ts` explicitly projects permitted summaries and omits raw rows. `demonstration.ts` calls the established engines only for its original isolated toy data. The existing root providers remain the lifecycle boundary; a small ReadinessProvider retains project state across client navigation.

Evidence records are immutable snapshots with unique monotonic session IDs/revisions. The shared evaluation key compares exact structured claim/design/source, dataset identity/profile version and selected immutable output identity/revision/status/reason. Unselected history and learner reflections do not change computed findings. Both Evidence Checker and Readiness use the same key; a late evaluation publication is rejected when current inputs no longer match. Eight output and four evaluation snapshots bound retention. Output/evaluation eviction is explicitly missing, never silently substituted.

No dataset is reparsed, no worker/infrastructure/dependency/backend is duplicated, and no dataset is passed to a server component, API, storage or external AI service. Project/review/journal/response state remains in browser memory. Clear accepted session also releases readiness/evidence state; local readiness reset retains the accepted dataset and other modules. Refresh/tab closure loses state. Reset/delete and changed-context rebind controls require a second explicit confirmation and explain export first. Reset readiness also clears the journal and responses; journal-only reset is available.

## Twenty-four criteria, version 1.0

Every criterion carries a stable ID/version, educational purpose, applicable conditions, required evidence/reflection, next investigation, module link, limitation, dependency list and workflow stage. The complete definitions are authoritative in `catalog.ts` and exported with assessments.

| Dimension                     | IDs      | Required review topics                                                                                              |
| ----------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------- |
| Question and objectives       | RR-Q1–Q3 | exact question/context; objectives and intended population; explicit hypothesis or exploratory route                |
| Dataset quality/provenance    | RR-D1–D3 | profile and identity; provenance/measurement definitions; missingness/duplicates/outliers and student investigation |
| Exploration/visualization     | RR-V1–V3 | applied chart revision; choice rationale; scales, warnings and eligible/displayed/excluded counts                   |
| Methodology                   | RR-S1–S3 | exact method/result; design rationale; model-based uncertainty and interpretation                                   |
| Evidence/interpretation       | RR-E1–E3 | actual evaluated claim; direction/group/prediction alignment; generalization scope                                  |
| Bias/limits/ethics            | RR-B1–B3 | alternatives and bias concept links; known limitations; privacy/permission/representation/possible harm             |
| Reproducibility/documentation | RR-R1–R3 | manifest and authorized original data plan; contextual decisions; remaining questions                               |
| Communication                 | RR-C1–C3 | audience/explanation plan; reviewed student presentation responses; student-authored bounded conclusion             |

Hypothesis is explicitly optional for exploratory work; inferential uncertainty is not applicable for a current descriptive method; population-generalization review is not applicable for an explicitly sample-limited claim. Other criteria cannot be arbitrarily marked not applicable. Structured applicability is distinct from a student decision/reason. No requirement for a universal p-value threshold, sample-size threshold, quality score, absence proof or statistical-significance gate is introduced.

## Review states, dependencies and traceability

- **Not started:** prerequisites are current but the required student information/reflection is absent.
- **Information required:** a prerequisite/context/output/evaluation is missing, stale or unavailable, applicability is unknown, or the relevant actual rule reports missing information.
- **Evidence available:** required inputs are present; scientific adequacy remains for the student/educator to assess.
- **Student reviewed:** current scoped learner decision plus required inputs, without an overriding missing-information/concern finding. It is a review activity record.
- **Needs investigation:** an actual linked concern/inconsistency or a current student investigation decision. A student review never suppresses the unresolved finding.
- **Not applicable:** an explicitly supported structured route as described above; the separate student decision/reason remains visible.

Review scope compares exact versioned contextual dependencies. Changed questions, dataset IDs, claim meanings, selected/configuration revisions, source/design assertions, required project responses, journal or presentation responses make affected decisions stale. Scope is conservative: changing some context can require broader reassessment. A repeated dataset with a new session identity is a replacement, not the original. Question/dataset rebind requires confirmation, clears dependent review decisions and presentation responses, and explicitly associates retained project assertions with the new context. Journal entries retain their old question/dataset/output IDs; old conclusions are not transferred. Stale reviews remain visible until deliberately reviewed again. Student notes independent of the changed result are retained; no narrative is generated.

A selected output's currentness requires accepted dataset identity, current immutable revision, the explicitly selected claim binding and a usable result. Actual evaluations additionally require matching current structured inputs. Historical findings are exported as historical with their own claim/source/design and reference identities; they are not used to describe current gaps. No current evaluation means unknown gaps, never zero established concerns. Underlying computed counts remain separate from asserted collection/design/source reliability.

Gap analysis reuses EC-01–EC-30 findings. Missing information and inconsistencies retain their distinct rule statuses and references. The action list first places missing/stale prerequisites, then workflow stages 1–5. Each item includes attention, reason, refs, investigation, module and student versus student/educator judgment. This order is a workflow heuristic, not an empirically validated risk ranking. No action writes a conclusion or automatically resolves a rule finding.

## Student journal and presentation

Up to 80 journal entries, each up to 2,000 characters: decisions, methods, data-quality investigations, alternatives, limitations, question changes, student-entered mentor feedback, remaining questions and student-authored conclusions. Each retains session timestamp, question/dataset context and output/evaluation references. Entries can be deleted with confirmation or the journal reset/exported. No identity or real mentor account is requested. Reflections and conclusions are never synthesized.

Presentation selects original prompts from the actual method, claim scope and current unresolved evaluation. Responses are student-authored, bounded to 2,000 characters and separately marked reviewed. Changes to relevant structured context make prior responses historical. Responses are not semantically graded.

## Original full-workflow demonstration

`readinessDemonstration()` version 1.0 creates 36 entirely fictional records, with no real collection, people, locations or provenance. Shade index is `(j mod 6)+1`; synthetic temperature is `28 − 0.6x` plus offsets −0.8, 0.2, 0.6 cycling by six-record blocks. At zero-based j=8 temperature is deliberately blank. Site labels alternate invented east/west. Repeated combinations are intentional toy duplicate records. No random seed is used.

The existing Doctor profiler, Studio scatter transformer, Statistics Pearson engine and Evidence Checker compute all displayed results from that fixture. There are 35 complete pairs, one missing temperature, 17 repeated records beyond first occurrence, and an association coefficient of approximately −0.866798. An independent rational-sum fixture checks that coefficient (centered XX=3666/35, YY=8754/175, XY=−2196/35). There are intentionally unresolved precision/representation/missingness/duplicate/alternative-explanation questions. Independence, observational design, convenience selection, model assumptions and measurement meaning are explicit teaching assertions, not independently established facts. The question is a sample-limited association; no causal or population result is offered. Bias links lead to synthetic lessons only.

The demonstration has separate local state and fixed IDs and never calls dataset load/clear, research publication or project setters. Opening, reviewing, exporting, resetting and leaving it cannot replace accepted research. Reopening after leaving/navigation starts a fresh isolated review. Its fields explain the fixture; learner journal, review reasons, presentation answers and conclusions start empty. To complete the guided exercise, inspect computed summaries and findings, enter your own decisions/alternatives/limits/conclusion, review each applicable criterion, prepare responses and export the labeled synthetic report. Some concerns should remain unresolved. Completing the review is not solving all methodological questions.

## Reports, manifest and privacy

Explicit local downloads: fixed-name JSON structured report, human-readable text, section/field/value CSV summaries, and standalone manifest JSON. Report/manifest include a UTC ISO generation timestamp, schema/application/checklist/method/evidence versions, question/objectives/assertions, source/profile, selected configurations and aggregates, estimates/intervals/effects/p-values, counts and assumptions, actual findings and refs, reviewed/unreviewed/stale criteria, unresolved work/actions, journal/reflections, presentation and limitations. A frozen preview indicates when inputs change; regenerate before print. Print CSS shows the report and hides workspace controls/navigation.

Default exports explicitly strip included/excluded row-index arrays, source filenames, raw datasets, individual-level tables and plot marks. They do **not** dump the full Evidence Checker input, which contains logical indices. No observation arrays are embedded inside an evaluation. Category selections, headers, private prose and aggregate summaries may still be sensitive and are disclosed. Free text is React text; previews are plain `pre` text. No unsafe HTML or Markdown rendering is added. CSV reuses tested formula/control-prefix escaping, filenames are fixed, downloads require a click and Blob URLs are revoked on completion/unmount. Downloaded files persist on the device and remain the student's responsibility; browser cleanup is not forensic erasure.

The manifest includes dataset session identity/profile/source, asserted provenance, characteristics, variable identities/types, chart/analysis configs, confidence/model/missingness settings, included/excluded counts, method versions, analysis seeds/procedures, evidence/checklist versions and limits. Bias experiments are explicitly separate and no empirical seed record is invented. The original authorized dataset, values/order/missing encodings, compatible source/dependency lockfile and collection/decision documentation are required to repeat a computation. A session ID is not a content hash or authenticity verification; a manifest alone guarantees neither reproduction nor generalization. Sharing data must respect permissions/privacy; no public data/code release is required by this tool.

## Educational review and public-source limits

The existing public DataJam analysis (`RESEARCH_AND_COMPETITOR_ANALYSIS.md`, accessed 2026-12-08) was reviewed for Phase 7 on 2026-12-10, without repeating discovery or accessing private channels. General dimensions concerning answerable questions, data suitability, methods/charts, defensible conclusions, limitations and communication informed original prompts. Older high-school 2026 and community-college 2025–26 editions do not establish the current governing rubric. Live 2026–27 labels and conflicting deadline listings remain unresolved. No official scoring, deadline, compliance, affiliation or endorsement claim is added.

Additional primary guidance reviewed 2026-12-10:

- [National Academies (2019), computational reproducibility](https://www.nationalacademies.org/read/25303/chapter/7): repeating computation depends on the same data/methods/conditions. Supports explicit inputs/settings and the boundary that a manifest alone is insufficient; it does not establish this tool's reproducibility.
- [Center for Open Science, TOP guidelines (2025 framework)](https://www.cos.io/initiatives/top-guidelines): distinguishes disclosing research practices from independently verifying computation/results. Supports visible provenance/protocol/analysis/reporting information. InsightLab does not implement TOP certification or require public disclosure of confidential data.
- Methodological interpretation continues to use the primary ASA, Greenland et al., STROBE, Hernán and NIST sources already recorded in `EVIDENCE_CHECKER.md` and `STATISTICAL_METHODS.md`. Readiness projects those rules rather than introducing competing causal, inferential or missingness rules.

This is an internal implementation/methodological review against sources and independently specified acceptance cases. Independent educator, domain-methodologist, actual assistive-technology and real-device review remain outstanding. Phase 8 must be separately authorized.
