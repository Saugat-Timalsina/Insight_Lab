# Original synthetic teaching datasets

All observations are fictional, hand-authored for InsightLab on 2026-12-08. Sidecar `.provenance.json` files record creator, construction, codebook, units, row counts, teaching purpose and limitations. No observed student records or third-party datasets are included. These original synthetic CSVs are released under [CC0-1.0](../../LICENSES/CC0-1.0.txt). The codebooks and provenance descriptions are CC-BY-4.0; see [exact scopes](../../LICENSE_SCOPE.md).

| CSV                       | Shape  | Intentional characteristics                                                                       |
| ------------------------- | ------ | ------------------------------------------------------------------------------------------------- |
| community-garden.csv      | 24 × 7 | Complete introductory measurements, categorical groups, ISO dates and booleans; no duplicate rows |
| workshop-messy.csv        | 16 × 6 | 12 missing cells, 2 excess duplicate rows, padded IDs, mixed entries, whitespace and literal NA   |
| travel-representation.csv | 40 × 5 | 36 Riverside/4 Hilltop entries, one 180-minute high value, shared Library noticeboard recruitment |

Use these to ask what a profile can verify and what requires collection context. Unequal categories are not automatically bias; outliers are not automatically errors. Synthetic values cannot support claims about real people or places.

The CSVs are authoritative. `npm run examples:sync` validates provenance headers/counts and regenerates `src/content/example-data.json`, keeping example loading local without a fetch. Unit tests detect drift.

Anything in public is readable if the app is deployed. Future real datasets require source-level redistribution review. Never add sensitive records, restricted teaching materials, contacts or test injection payloads here.
