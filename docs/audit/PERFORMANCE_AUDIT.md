# Independent performance and resource audit

2026-12-10. New `scripts/audit-performance.mjs` generates its own original deterministic category/date fixture: **5,242,880 bytes, 20,000 rows, 100 columns simultaneously**, with bounded cell padding. The extra date column enables chronological charts; no real student data is used. It exercises the accepted source through all six modules, all eight analyses, all eight simulations, exports, replacement/cancel/restart and ten complete navigation cycles. `audit-stress.mjs` adds simulation numeric control maxima/options and the full 80-entry journal/report cap.

Environment: **Apple M5, 24 GiB RAM, macOS/Darwin 25.5.0 arm64, Node 24.22.0, Chromium 159.0.8154.6**. Normal production build, warm local assets, reduced motion, no concurrent test suite. Three UI samples per computation; ten navigation samples; one cancel/restart sequence per CPU condition. Browser control overhead, polling, message cloning, debounce and two animation frames are included where applicable. Raw samples: [independent-performance.json](evidence/independent-performance.json), [independent-stress.json](evidence/independent-stress.json).

## Main workflow

All values below are median **milliseconds**, except the explicitly single-sample restart. The second condition uses **CDP 4× main-page CPU throttling**. Worker throttling is not established; similar worker timings are not evidence of a fourfold slower physical device.

| Workflow                                             | Normal | Simulated 4× main-page CPU |
| ---------------------------------------------------- | -----: | -------------------------: |
| Import → completed preview                           | 1044.6 |                     1550.8 |
| 30-rule evaluation → rendered result                 |   82.5 |                      100.0 |
| 24-criterion binding + report preview                |  116.6 |                      167.2 |
| One six-module navigation cycle                      |  650.1 |                      716.8 |
| Restart canceled full-limit replacement (one sample) |  824.7 |                      890.4 |

Normal worker load records: parsing **37.7–39.8 ms**, profiling **405.1–440.1 ms**, message round trip **462.5–500.9 ms** including the restarted replacement. At 4× page CPU, parse **38.4–39.8 ms**, profile **418.1–444.1 ms**, round trip **483.0–527.0 ms**. These are actual ready replies, not a prior preview mistaken for completion. Initial timing synchronization was corrected to require the new `Dataset ready` status; incomplete harness attempts are excluded.

## Charts and statistics

| Chart build → ready + frames | Normal | 4× page CPU |
| ---------------------------- | -----: | ----------: |
| scatter                      |   83.4 |        99.7 |
| histogram                    |   82.9 |        83.6 |
| bar                          |   96.0 |        99.8 |
| box                          |   83.3 |        99.9 |
| line                         |   83.3 |       132.0 |
| heatmap                      |  100.6 |       100.9 |

These chart medians include **warm prepared-cache hits**. They are not cold transformation timings. The first 12-variable/144-cell heatmap request takes **403.0 ms** normal and **377.0 ms** in the page-throttled condition, compared with warm requests around 11–15 ms. Initial line aggregation is 28.4/21.2 ms; scatter initial request 33.5/18.3 ms. Worker records retain every request. Fifty-bin histogram, eight-category bars/boxes, 240 aggregated dates and a sampled 1,000-mark scatter are rendered from all 20,000 eligible rows. This fixture does not maximize every permitted category/date arrangement simultaneously.

| Statistical Run → ready + frames | Normal | 4× page CPU |
| -------------------------------- | -----: | ----------: |
| descriptive                      |  116.7 |       150.0 |
| pearson                          |  133.2 |       149.8 |
| spearman                         |  132.4 |       166.9 |
| regression                       |  133.2 |       166.4 |
| welch                            |  117.4 |       138.1 |
| paired                           |  130.6 |       166.5 |
| anova                            |  117.3 |       158.8 |
| chi-square                       |  116.7 |       152.0 |

Actual analysis-input selection/cloning records span **17.1–22.0 ms** normal, **18.1–33.1 ms** throttled; analysis worker runs **12.8–47.4 ms** and **12.9–53.6 ms**. These include the large-n Spearman approximation. Exact/Monte Carlo permutation limits receive boundary unit checks; this full-source fixture is not the 500-pair permutation workload.

## Simulations, report limits and exports

All eight default lessons run through actual UI: median replay/reset walls **232.0–333.3 ms** normal, **228.9–249.9 ms** throttled. Supplemental runs set numeric controls to their documented maxima and last declared select options, seed **20261210**; all eight complete three replays per condition. They include n=400, sampling n=1,000/trials=400, outlier n=200, 30 bins and 200 tests ×2,000 families. Supplemental median walls **368.1–396.9 ms** normal and **382.0–398.5 ms** throttled include debounce and observation polling. Unit model sweeps separately cover every option and min/max; one stress configuration per model is not all Cartesian combinations. Warm-up variance and unthrottled workers explain why a few throttled samples are faster; no speedup claim is made.

The 80-entry journal stress retains **2,000 characters per entry**, disables further additions, preserves the text in a **331,172-byte JSON report**, and completes previews at median **81.4/133.8 ms** and JSON download **43.7/55.2 ms**. This separate isolated-demo stress does not simultaneously maximize every project/review/presentation field on the full-size uploaded dataset.

Full-source local exports complete in **28.9–66.5 ms** normal and **42.4–80.1 ms** throttled across SVG, PNG, chart CSV/methodology, Evidence JSON and all four Readiness formats. Evidence JSON is 464,229 bytes; Readiness JSON 185,833 bytes; chart PNG 162,387 bytes. These durations include automation and browser download preparation, not isolated serialization or durable-disk latency.

Cancellation from file selection through observed canceled state takes **322.5/993.1 ms**; it includes transferring the 5-MiB synthetic fixture to the browser and canceling the new job, not just the cancel button's response. The previously accepted 20,000 rows remain. Restart genuinely completes a new ready reply. Existing delayed-overlap regressions separately verify race correctness independent of machine speed.

## Cleanup and repeated navigation

After ten cycles (**60 module transitions**) per condition, the fixture remains coherent. Instrumentation counts **72 created /72 terminated functional workers** by confirmed clear in each run. It retains scalar metadata only, avoiding a measurement-created strong reference to every worker. URL cleanup is independently tested by canaries and exporter regressions.

Requested-GC **main JavaScript isolate used MiB**:

| Observation          | Normal | 4× page CPU |
| -------------------- | -----: | ----------: |
| empty                |   2.54 |        2.56 |
| accepted-source      |   6.87 |        6.40 |
| full-workflow        |  14.73 |       13.88 |
| after-60-navigations |  13.59 |       12.73 |
| after-replacement    |  15.27 |       14.27 |
| after-clear          |  13.35 |       12.44 |

The post-navigation heap does not grow monotonically from the completed workflow. Clear reduces used heap/DOM after replacement, but **does not return to the empty-page heap**: loaded code/router caches/browser instrumentation remain. This is not proof of no leak. `Runtime.getHeapUsage` excludes worker heaps, native buffers, File backing, GPU, browser process and OS; requested GC is not guaranteed reclamation or forensic erasure. DOM nodes fall from 18,846 after replacement to 10,135 after clear in this probe, still above the initially loaded route.

## Practical limits

No physical low-memory phone/Chromebook, real Safari, battery, sustained multi-hour classroom load, browser memory-pressure eviction, slow-network hosting or quantitative whole-process leak study occurred. CPU emulation is explicitly simulated. No desktop result is a device guarantee or reason to raise limits. Real target-device/assistive-technology validation and staged host measurement remain conditions for a broader educational release. Reproduction commands and raw evidence are linked in the test-quality report.
