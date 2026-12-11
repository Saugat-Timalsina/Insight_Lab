# Dataset Doctor: implementation and integration

Phase 2, method version **1.0**. All processing is local to a dedicated browser worker. No upload endpoint, persistence, quality score, automatic repair, or AI service exists.

## Ingestion contract

One UTF-8 comma-separated .csv file per import. Standard quoting, escaped quotes, embedded newlines, CRLF, and UTF-8 BOM are supported. MIME is a hint; extension, byte size, encoding, NUL content, header structure, record width, and cell lengths are checked.

| Bound                 | Enforced behavior                                               |
| --------------------- | --------------------------------------------------------------- |
| File                  | <= 5,242,880 bytes (5 MiB), checked before reading              |
| Data rows             | <= 20,000; the header is excluded                               |
| Columns               | <= 100                                                          |
| Header                | <= 256 UTF-16 code units; nonblank; unique after trim/lowercase |
| Cell                  | <= 10,000 UTF-16 code units                                     |
| Preview               | 20 rows per request                                             |
| Frequency page        | 10 raw categories per request                                   |
| Import watchdog       | 30 seconds                                                      |
| Detail query watchdog | 5 seconds                                                       |

Invalid imports are rejected atomically. No partial result or silent truncation is accepted. Original header text and parsed cell strings are retained. CSV quote syntax is decoded by the parser; case and surrounding spaces are not normalized in stored values.

Wholly blank physical records outside quotes are counted and skipped. A final line terminator is not counted as an extra blank record. Quoted empty fields and delimiter-only records remain observations. This policy cannot determine whether a blank physical line was intended as an observation; encode intentional missing observations as fields.

## Type and missing-value policy

Only blank/whitespace-only cells are missing. NA, N/A, null, -, and zero are literal values. There is no automatic missing-token substitution or imputation.

Recognition uses a trimmed analytical view; raw strings remain unchanged:

- Numeric: complete finite decimal/scientific grammar, never prefix parsing. Leading-zero mantissas and integers outside the safe integer range stay protected text. Nonzero numbers that underflow to zero are excluded.
- Boolean: literal true/false, case insensitive; 0/1 and yes/no are not assumed boolean.
- Date-like: actual ISO YYYY-MM-DD calendar dates, validated without locale guessing.
- Mixed: recognized numeric/date/boolean entries coexist with another incompatible kind.
- Categorical: other nonmissing strings; potential numeric identifiers default here.
- Unknown: no nonmissing values.

Invalid-only date/number patterns stay categorical with precise diagnostics; the system does not invent multiple types. Numeric inspection of a nonnumeric column requires the student's explicit checkbox choice. That view excludes incompatible/protected entries and reports valid/missing/incompatible denominators.

Potential identifier heuristics: identifier/code-like header, protected number strings, or >=98% distinct raw labels with >=10 observations. These are possible identifiers, not certification. Unique numeric measurements are not flagged merely because they are unique.

## Counts and summaries

Rows and columns describe parsed records. Missing totals count cells and affected rows. Duplicate excess counts exact repeated tuples after the first; no trimming/case folding or naive delimiter joins. Near-duplicates are not detected.

Raw unique counts exclude missing values. A raw constant has one distinct nonmissing raw string; all-missing is separate. Numerically equivalent strings such as 1 and 1.0 remain separate raw categories, even though a numeric view has zero spread.

Frequency counts are exact; proportions use nonmissing n. Ties are retained. Sorting is descending count then raw UTF-16 lexical order. All categories are available through pagination, never silently merged into Other.

Numeric summaries use all compatible finite observations: valid/missing/incompatible n, mean, median, minimum, maximum, range, sample variance/SD, Q1/Q3, IQR, and potential outlier count. Means use shifted/scaled compensated sums; SD uses scaled centered deviations. Variance uses n-1. Quantiles use Hyndman-Fan Type 7. n<2 makes sample variance/SD unavailable.

Subnormal magnitudes below 2.2250738585072014e-308 make derived summaries unavailable; observed min/max/range remain available when finite. Underflowing variance, overflowing ranges/fences, and unsupported histogram edges produce reasoned unavailable states. These are finite double calculations, not arbitrary-precision arithmetic.

IQR screening requires n>=4 and IQR>0; strict outside values below Q1-1.5*IQR or above Q3+1.5*IQR are flagged. Equality to a fence is not an outlier. Flags never remove data or prove error. IQR=0 disables this screening rather than labeling every nonmodal value an error.

Histograms use ceil(sqrt(n)) equal-width bins capped at 30, reduced if finite precision cannot represent distinct edges. Lower boundaries are inclusive; only the last upper boundary is inclusive. Constants use one bin. Counts sum to valid n. Numeric raw frequencies are available in a disclosure; categorical/mixed frequencies remain directly visible. Chart tables provide equivalent values. Display uses seven significant digits, with scientific notation for extreme magnitudes; raw preview strings are not rounded.

## Explainable diagnostic rules

Every rule has observed evidence, why it might matter, what to investigate, and a limitation:

- Dataset missingness, exact duplicate excess, and a <30-row small-dataset prompt.
- Raw constants, possible identifiers, incompatible types, invalid calendar dates, unrepresentable numeric strings, surrounding spaces, IQR outliers, category imbalance, and precision concerns.

The 30-row prompt, >=90% category dominance (>=10 nonmissing entries and >1 category), and identifier thresholds are teaching heuristics, not hypothesis tests or universal sample requirements. Imbalance is not proof of bias. Missingness alone does not establish its mechanism. A clean-looking profile cannot establish validity.

Dataset-level diagnostics are grouped below the preview; column-level diagnostics follow the selected column. No arbitrary quality score or grade is produced.

## Session and worker API

The root DatasetProvider owns one accepted worker plus at most one pending import worker. It retains the last File only in browser memory for restart. A replacement is accepted only on ready; cancel/error/timeout leaves the last accepted worker intact. Clear/reset terminates both, rejects pending queries, and releases File/profile/preview references. Reload creates a fresh empty provider. This is application cleanup, not forensic erasure or deletion of the source file.

The raw table, frequency caches, and derived views live in the accepted worker. React receives the profile and bounded pages only. Navigation to another module shares the provider without another import. Next may retain inactive route DOM, so lifecycle control belongs to the provider rather than page-unmount assumptions.

Types live in src/types/dataset.ts:

- load: jobId, File, source (local/synthetic). Each worker accepts one import.
- progress/ready/error: correlate by jobId; errors never echo raw cell contents.
- preview: jobId, requestId, offset -> <=20 raw rows with one-based parsed record index and duplicate marker.
- column: jobId, requestId, columnId, offset -> numeric compatible-subset summary and <=10 frequencies.
- query-error: safe message for an invalid view request.

Generated c0/c1/... column IDs avoid user-header object keys. Request/generation IDs reject stale results. Unknown job requests do not reveal another dataset. Timeouts prevent orphaned queries. Workers are terminated on provider teardown.

Future consumers use useDataset() for the accepted profile and bounded preview/column requests. A nonnumeric column's compatible-subset summary is not permission to treat an identifier as a measurement. Phase 3 now adds typed chart/category/export requests against the same accepted table without reparsing; see VISUALIZATION_STUDIO.md for the implemented contract.

## Examples and verification

Three original synthetic CSVs and sidecar provenance files are under public/datasets. The authoritative CSVs are mirrored into a tiny bundled JSON to avoid example-fetch races or network requests. npm run examples:sync checks codebook headers/row counts before updating the bundle; unit tests verify synchronization.

See STATISTICAL_METHODS.md, PRIVACY_AND_SECURITY.md, TESTING.md, and PERFORMANCE.md for references, boundaries, actual results, and measured limits.
