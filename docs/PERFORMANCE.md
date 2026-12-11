# Worker and visualization performance

## Phase 8 independent measurements (2026-12-10)

New exact 5-MiB/20,000-row/100-column date fixture: import-to-preview median 1,044.6 ms normal / 1,550.8 ms at simulated 4× main-page CPU. Full methods/charts/models, exports, 60 navigation transitions, replacement/cancel/restart and 80-entry journal are measured. Worker/native/OS memory and physical low-memory devices remain unverified; cache-hit UI medians are separated from cold calculations. See the [independent performance audit](audit/PERFORMANCE_AUDIT.md) for raw samples, cleanup proxies and limits. Earlier benchmarks below remain historical.

## Phase 7 readiness measurement (2026-12-10)

Measured separately from concurrent tests with `node scripts/benchmark-readiness.mjs`, normal production loopback port 3002, Chromium 159.0.8154.6, Node 24.22.0, Apple M5 / 24 GiB, macOS Darwin 25.5.0 arm64. Three warm samples per case; [raw samples](phase-7-benchmarks.json). One exact **5,242,880-byte / 20,000-row / 100-column** original synthetic source import supplies Doctor, Studio, Statistics, Evidence and Readiness; readiness never reloads/reparses it. Long claim/source fields and later all thirteen project text fields (2,000 characters each), all 24 expanded criteria and their details are exercised. The maximum 80-entry journal/maximum saved-review combination and low-memory/real-device performance have not been benchmarked.

| Case                                                   | Median UI wall ms | Wall range ms | Largest 10-ms heartbeat gap ms | Report characters | DOM elements |
| ------------------------------------------------------ | ----------------: | ------------: | -----------------------------: | ----------------: | -----------: |
| Full source limits, long claim/source                  |            115.77 | 114.94–147.29 |                          25.20 |           190,585 |        1,191 |
| Full source limits, long project, 24 expanded criteria |            115.92 | 112.53–116.00 |                          26.60 |           219,358 |        1,191 |

UI wall covers explicit binding, assessment/render, complete frozen preview generation, automation polling/scrolling and two frames; it is **not isolated computation, p95 input delay or a mobile result**. Heartbeat gaps are a responsiveness proxy; no heap, low-memory, battery or concurrent-workload claim is made. The bounded action list initially shows six items and progressively reveals six more; reports always contain the full plan. All criterion data remain inspectable through native disclosures.

| Local export       | Completed download wall ms |   Bytes |
| ------------------ | -------------------------: | ------: |
| JSON report        |                      42.97 | 219,369 |
| Text report        |                      29.43 | 209,067 |
| CSV summary report |                      33.09 | 276,058 |
| Manifest JSON      |                      30.53 |  40,730 |

Download times include preparation, browser/automation and completed local download, not isolated serialization or disk latency. Every measured export omits `includedRows`/`excludedRows`; no raw table/plot is added by Readiness. Existing method results/denominator counts are reused. Dataset session IDs are references, not cryptographic content identities or authenticity checks.

## Phase 6 evidence evaluation benchmark (2026-12-09)

Apple M5 / 24 GiB / arm64 Darwin 25.5.0, Node 24.22.0 and Chromium 159.0.8154.6. Normal production build, warm assets, no throttling or concurrent browser tests. Reproduce with normal build, `npm run start -- --port 3002`, then `npm run benchmark:evidence`. Restart preview after rebuilding. [Original samples and workload metadata](phase-6-benchmarks.json).

Three warm runs per case. Each case explicitly displays all findings, paged to eight cards; generated figures/source preparation are excluded. Main-thread engine duration includes input validation, thirty scoped checks and immutable result copying; it is the UI-displayed measurement rounded to 0.1 ms. Wall time runs from Evaluate click through the ready result and two animation frames, including automation polling/scrolling and rendering. The roughly 82-ms wall times are dominated by this measurement path; they are not p95 user input delay or isolated calculation latency.

| Case                             | Median engine displayed ms | Median UI wall ms | UI wall range ms | Largest 10-ms heartbeat gap ms | Result DOM elements |
| -------------------------------- | -------------------------- | ----------------- | ---------------- | ------------------------------ | ------------------- |
| demo-association                 | 0.3                        | 76.3              | 72.8–87.9        | 21.9                           | 449                 |
| demo-causal                      | 0.2                        | 82.7              | 82.3–84.8        | 20.6                           | 449                 |
| demo-no-effect                   | 0.3                        | 82.6              | 80.7–83.9        | 19.7                           | 449                 |
| demo-population                  | 0.2                        | 82.3              | 81.9–82.4        | 18.5                           | 450                 |
| demo-small-effect                | 0.3                        | 83.0              | 82.7–84.3        | 19.8                           | 455                 |
| demo-anova-pair                  | 0.3                        | 82.2              | 81.6–82.3        | 19.0                           | 464                 |
| demo-stale                       | 0.2                        | 82.1              | 79.7–82.8        | 18.7                           | 449                 |
| source-at-all-caps               | 2.3                        | 82.5              | 82.3–83.8        | 21.0                           | 449                 |
| source-at-all-caps-and-long-text | 2.2                        | 82.5              | 82.5–85.1        | 21.5                           | 449                 |

The accepted source simultaneously reaches **20,000 rows, 100 columns, 5,242,880 bytes**. It is imported exactly once; both source cases reuse the same real Pearson result snapshot without reparsing or recalculating statistics. The long-text case sets the claim, known limitations and five source fields to 2,000 characters each. All seven demonstrations use original computed 84-row fixtures, isolated from that research source.

At all source caps, the engine median is **2.3 ms**, or **2.2 ms** with long text. Largest measured UI wall time: **87.9 ms**; largest observed main heartbeat gap: **21.9 ms**. All 30 rules are evaluated; eight finding cards and bounded summary rows render at once. Up to eight history entries may be retained, but normal evaluation binds one analysis and one optional chart; this benchmark uses one analysis and does not measure worst-case history heap usage.

The long-text JSON report contains **464,005 characters** and all **20,000 included logical row indices**. One completed local JSON download takes **48.3 ms**, including browser preparation, automation and completed download reading, not isolated serialization or disk latency. CSV/text format safety is tested; separate throughput timing for those formats is not claimed. File size/character counts are not heap measurements. Exclusion-index projection is deterministic traceability accounting, not a new statistical calculation.

No new worker is justified for this bounded rule workload; CSV, profiling and statistical computation remain in existing workers. A scheduled main-thread evaluation exposes loading/cancellation and safe errors, and stale reports are blocked. No cold-import benchmark rerun, mobile/low-memory hardware, heap/peak allocation, battery, multi-tab or thermal assessment was conducted. Desktop timer gaps are a responsiveness proxy, not a universal performance/security/accessibility guarantee. Existing data caps and earlier parser/statistical regressions are preserved.

## Phase 5 analysis benchmark (2026-12-09)

Apple M5 / 24 GiB / arm64 Darwin 25.5.0, Node 24.22.0, Chromium 159.0.8154.6. Normal production build, warm assets, no CPU throttling or concurrent tests. Reproduce: `npm run build`, `npm run start -- --port 3002`, then `npm run benchmark:statistics`. Restart preview after rebuilding. Raw original synthetic configurations/samples: [phase-5-benchmarks.json](phase-5-benchmarks.json).

The accepted source simultaneously reaches **20,000 rows, 100 columns and 5,242,880 bytes**. Each method uses that same accepted source without reparsing. Welch explicitly selects two of eight groups (5,000 included; 15,000 filtered); the other seven analyses include all 20,000. Three fresh statistics workers per method measure startup, structured input cloning, computation and bounded reply/receipt, excluding source extraction and fixture construction. Source extraction is separately measured once through the existing dataset worker.

| Method      | Worker median ms | Worker range ms | UI Run wall ms | Largest UI heartbeat gap ms | Extraction ms | SVG elements | JSON / CSV serialization ms |
| ----------- | ---------------- | --------------- | -------------- | --------------------------- | ------------- | ------------ | --------------------------- |
| descriptive | 40.8             | 40.7–42.8       | 90.1           | 31.7                        | 23.8          | 49           | 3.3 / 16.2                  |
| pearson     | 43.0             | 42.6–43.3       | 106.3          | 29.2                        | 24.1          | 20           | 2.4 / 15.9                  |
| spearman    | 57.6             | 57.5–57.7       | 119.9          | 22.8                        | 21.8          | 40           | 3.0 / 24.8                  |
| regression  | 56.8             | 56.6–57.0       | 121.3          | 24.6                        | 24.3          | 44           | 4.8 / 25.2                  |
| welch       | 15.1             | 14.8–15.6       | 114.1          | 20.3                        | 18.3          | 28           | 0.1 / 0.2                   |
| paired      | 49.9             | 49.3–50.7       | 105.0          | 27.9                        | 21.9          | 69           | 2.7 / 21.3                  |
| anova       | 43.4             | 43.3–43.5       | 96.1           | 24.2                        | 22.9          | 70           | 0.5 / 0.2                   |
| chi-square  | 33.5             | 33.4–33.7       | 113.6          | 24.8                        | 23.1          | 24           | 0.4 / 0.2                   |

A separate original **500-pair, 4,999-permutation** Spearman workload measures 51.8 ms median (51.7–53.8 ms), exercising the heaviest supported permutation sample size. This standalone worker case does not claim UI filtering. Small-n exact enumeration is independently tested, not separately benchmarked here.

Full UI Run measurements are one run per method through a completed result and two animation frames, including extraction, worker startup/computation, automation and rendering. The largest observed wall time is **121.3 ms**, with a largest observed 10-ms main-thread heartbeat gap of **31.7 ms**. These are responsiveness observations on this desktop, not p95 input-delay, frame-rate or mobile guarantees. Worker-only heartbeat gaps include messaging and are not worker CPU measurements.

Bounded replies contain at most 20 rows per numerical table and 1,000 deterministic scatter points. All included rows enter statistics and full worker-held derived tables. Largest serialized initial reply: 269,098 characters. Largest JSON export: 2,696,650 characters; CSV: 6,070,909 characters (both regression). Derived export records can exceed the source-file byte cap. Export timing measures serialization/message delivery, excluding OS save and filesystem latency. Character counts are not heap measurements.

No cold-import rerun, heap/peak-allocation, low-memory/mobile hardware, multi-tab, battery or sustained thermal study was performed. Existing import-limit/parser regressions remain covered. Accepted data, selected worker copies and derived tables consume more memory than the source CSV. Cancellation terminates the analysis worker; a 10-second watchdog returns an error. Input caps are unchanged. Numerical/reference evidence is separate from timing; see [Statistics Lab contract](STATISTICS_LAB.md).

## Phase 4 experiment benchmark (2026-12-09)

Apple M5 / 24 GiB / arm64 Darwin 25.5.0, Node 24.22.0 and Chromium 159.0.8154.6. Restored normal production build; no CPU throttling or concurrent browser tests. Reproduce with `npm run build`, `npm run start -- --port 3002`, then `npm run benchmark:experiments`. Restart preview after a rebuild. Raw original synthetic measurements/configurations: [phase-4-benchmarks.json](phase-4-benchmarks.json).

Three fresh simulation workers per lesson, warm asset cache. Worker wall time includes startup, calculation, structured reply and receipt; excludes constructing the config and post-result JSON-size measurement. Stress cases: Simpson/confounding/causation n 400; outlier n 200 + 1; sampling N 1000 / n 1000 / 400 weighted repetitions; misleading 30 bins; missing MNAR calibration over 1000 with 70 iterations; multiple 200 tests × 2000 families=400,000 draws. These are bounded heavy cases, not exhaustive timing distributions for every control combination.

| Lesson      | Worker median ms | Worker range ms | UI replay wall ms | Largest UI 10-ms heartbeat gap ms | Plot SVG elements |
| ----------- | ---------------- | --------------- | ----------------- | --------------------------------- | ----------------- |
| simpson     | 5.7              | 5.1–7.9         | 243.8             | 20.9                              | 63                |
| sampling    | 140.6            | 139.6–171.9     | 810.6             | 16.8                              | 99                |
| confounding | 10.5             | 8.9–14.3        | 246.8             | 24.0                              | 42                |
| causation   | 8.6              | 7.6–11.3        | 251.8             | 19.6                              | 41                |
| outlier     | 8.2              | 7.6–10.7        | 250.9             | 19.4                              | 41                |
| misleading  | 4.9              | 4.5–7.6         | 245.6             | 23.4                              | 74                |
| missing     | 12.2             | 9.3–19.3        | 234.2             | 21.5                              | 78                |
| multiple    | 15.3             | 11.6–16.8       | 219.6             | 16.7                              | 134               |

UI replay is a separate single measurement per lesson, after applying all stress controls sequentially, from Replay click through a completed result and two animation frames. It includes the 120-ms debounce, automation scrolling/clicking/polling and rendering; it is not a p95 interaction-delay measurement. The largest measured UI replay was 810.6 ms; the largest main-thread heartbeat gap was 24.0 ms. Null worker heartbeat samples mean the worker completed before a scheduled tick, not zero latency. Reply JSON size peaked at 103,408 characters; this is not a heap/allocation measurement.

Compact scatter paths retain all generated observations with bounded SVG nodes; twenty-row numerical paging avoids rendering all 1000 records. Small bars fit mobile widths. Each change terminates stale work; cancellation/unmount terminate the worker, and a 10-second watchdog returns an error. No dataset workload or input-file limit was increased. No classroom/low-memory mobile hardware, heap/peak allocation, battery, multi-tab or sustained thermal stress assessment was performed. Desktop browser measurements do not establish mobile performance or security certification.

## Phase 3 visualization benchmark (2026-12-08)

Apple M5, 24 GiB, arm64 Darwin 25.5.0; Node 24.22.0, Chromium 159.0.8154.6; normal production build, no CPU throttling. No simultaneous browser tests during measurement. These are desktop-specific observations, not a classroom/mobile guarantee.

Reproduce: normal build, `npm run start -- --port 3002`, then `npm run benchmark:visualization`. Restart preview after every rebuild. The original synthetic fixture has three groups, repeated validated ISO dates, a padded text field and numeric cycles; x/y have an independent expected r=1. The largest file reaches **5,242,880 bytes, 20,000 rows and 100 columns together**, without exceeding cell/header caps. Smaller 12-column cases select nine numeric columns; the 100-column case selects twelve for the heatmap.

Three fresh workers per size import once and request each chart once, with warm assets. Timing includes transformation and bounded reply, excludes fixture injection/import, and has no chart-result cache hit. Each result independently checks eligible n, r, bin/group/time count conservation and pairwise n. Line uses explicit daily means; bar uses explicit means; box uses three groups. Raw samples: [phase-3-benchmarks.json](phase-3-benchmarks.json). Script output is ignored work; no student data are saved.

| Rows   | Columns | Bytes     | Median ms: scatter / histogram / bar / box / line / heatmap |
| ------ | ------- | --------- | ----------------------------------------------------------- |
| 100    | 12      | 3,775     | 0.7 / 0.1 / 0.2 / 0.2 / 0.4 / 2.1                           |
| 1,000  | 12      | 37,390    | 2.2 / 0.6 / 0.8 / 0.8 / 2.0 / 13.5                          |
| 5,000  | 12      | 186,790   | 5.2 / 2.1 / 2.7 / 2.5 / 5.3 / 61.2                          |
| 10,000 | 12      | 373,540   | 8.8 / 3.8 / 4.4 / 4.1 / 10.0 / 104.4                        |
| 20,000 | 12      | 747,040   | 15.3 / 7.8 / 8.6 / 8.2 / 19.2 / 218.7                       |
| 20,000 | 100     | 5,242,880 | 17.4 / 9.2 / 8.8 / 8.0 / 19.2 / 380.1                       |

At all input limits:

| Chart     | Median worker ms | Range ms    | Display units |
| --------- | ---------------- | ----------- | ------------- |
| scatter   | 17.4             | 17.2–17.4   | 1000          |
| histogram | 9.2              | 9.1–9.4     | 20            |
| bar       | 8.8              | 8.3–9.0     | 3             |
| box       | 8.0              | 7.8–8.0     | 3             |
| line      | 19.2             | 18.7–19.5   | 365           |
| heatmap   | 380.1            | 359.8–383.7 | 144           |

Full UI measurements run separately once per chart after the maximum import, from Build click through two animation frames. They include automation/scroll/action overhead and are not a repeated latency distribution. The heatmap uses twelve columns.

| Chart     | UI wall ms | Largest 10-ms heartbeat gap ms | SVG DOM elements |
| --------- | ---------- | ------------------------------ | ---------------- |
| scatter   | 85.4       | 22.8                           | 20               |
| histogram | 289.5      | 19.8                           | 29               |
| bar       | 294.1      | 17.7                           | 81               |
| box       | 178.3      | 17.5                           | 35               |
| line      | 124.0      | 20.9                           | 485              |
| heatmap   | 846.5      | 17.0                           | 459              |

Dense scatter initially produced 3,094 SVG elements and a 91.2-ms main-thread heartbeat gap. Composite paths retain the same 1,000 display points and full-data statistics with roughly twenty SVG elements in the measured ungrouped workload; the revised timing is above. More than 400 displayed points use that path layer, with table inspection instead of per-point hover. Smaller scatterplots retain Recharts interactions. Draft edits do not rerender an unchanged memoized canvas.

Worker heartbeats stayed around 10–12 ms in the recorded larger cases. Null/aggregate-zero means a request ended before a scheduled tick, not zero latency. Timer gaps are a responsiveness proxy, not frame-rate, GPU, interaction-delay or memory certification.

Input caps remain 5 MiB/20,000 rows/100 columns. Display caps remain 1,000 scatter points, 20 bar categories, 12 box groups, 8 line groups/1,000 resulting periods and 12 heatmap columns. Seven scatter group shapes distinguish groups without color alone. No source observation is silently sampled for statistics. Full eligible/derived tables stay in the worker; twenty rows return per page.

No low-memory/mobile-device, multi-tab, heap/peak-allocation, battery or broad high-cardinality stress study was performed. Accepted/pending raw datasets and a prepared chart cache consume more memory than CSV bytes. Use smaller files if a device struggles; a worker query timeout returns an error, not a fabricated result.

## Historical Phase 2 Dataset Doctor benchmark

Measured 2026-12-08 against the normal production build. Hardware: Apple M5, 24 GiB, arm64 Darwin 25.5.0. Browser: bundled Chromium 159.0.8154.6; Node 24.22.0. No CPU throttling. These are local measurements, not mobile/classroom-device guarantees.

## Reproduce

Build normally, start `npm run start -- --port 3002`, then run `npm run benchmark:dataset` from another terminal. Stop/restart production preview after rebuilding. The script creates original synthetic CSVs in memory, launches three fresh workers per case with warm asset cache, checks shape and the independent numeric mean 4.5, and writes ignored work/phase2-benchmarks.json. Raw recorded samples are checked in as [phase-2-benchmarks.json](phase-2-benchmarks.json). No student data are used or stored.

Worker wall time includes startup, File reading, parsing, profiling and profile reply. It excludes constructing the fixture and copying the test payload into the browser. The maximum case simultaneously reaches all three limits: 5,242,880 bytes, 20,000 rows, 100 columns. A protected padded-label column and 99 numeric columns vary 0–9; padding is spread over cells below the cell limit. Other cases use 12 columns. Three repetitions characterize this machine only.

| Data rows | Columns | Bytes     | Median worker wall ms | Range ms    |
| --------- | ------- | --------- | --------------------- | ----------- |
| 100       | 12      | 2,938     | 3.9                   | 3.8–5.4     |
| 1,000     | 12      | 29,038    | 8.0                   | 7.9–8.2     |
| 5,000     | 12      | 145,038   | 19.7                  | 19.5–20.5   |
| 10,000    | 12      | 290,038   | 35.1                  | 35.0–35.4   |
| 20,000    | 12      | 580,038   | 65.0                  | 63.6–65.5   |
| 20,000    | 100     | 5,242,880 | 448.9                 | 444.4–457.6 |

## UI and responsiveness

The maximum-file import was canceled in **36.7 ms**, measured from clicking cancel until the canceled status; the previous 24-row accepted dataset remained intact. Restart through rendering the first 20 preview rows took **830.9 ms**. This is one full UI run, not a distribution.

A main-thread heartbeat scheduled every 10 ms had a maximum observed gap of **12.4 ms** during maximum-file worker runs and **24.7 ms** during the full UI restart. A case finishing before a heartbeat can fire records null; an aggregate zero in the JSON means no tick was observed, not zero latency. Timer gaps are a responsiveness proxy, not a complete frame-rate or interaction audit.

## Decision and limits

Retain the provisional **5 MiB / 20,000 rows / 100 columns**, **10,000 UTF-16 code units/cell** and **256/header**. Workers do the heavy work, cancellation terminates them, raw previews are capped at 20 rows and frequency pages at 10. Imports have a 30-second watchdog; queries have 5 seconds. The benchmark supports these conservative caps on the measured machine; do not raise them without another device and workload review.

No heap/peak-allocation profiling, low-memory mobile hardware, high-cardinality maximum-shape stress distribution, battery, or multi-tab load study was performed. Parser strings, tuples, duplicate keys and frequency maps consume more memory than input bytes. Accepted and pending datasets can coexist during replacement. The limits are bounded, not a memory guarantee.
