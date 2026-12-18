# Original synthetic verification datasets

Created for Phase 10 on 2026-12-18 with scripts/phase10-statistical-reference.py. All values are invented; there are no observed people, students or real study sites. These are independent checks and educational examples, not calibrated environmental or intervention models. Exact data scope: [LICENSE_SCOPE.md](../../LICENSE_SCOPE.md), CC0-1.0 for the listed original data; code/documentation retain their separate terms.

- measurements.csv: four unique unit labels and value measurements 2,4,4,6. Values deliberately repeat; rows do not. No measurement units are implied.
- shade.csv: six unique fictional site labels; shade_hours is hours, temperature_c is °C. An intentionally negative association with a non-perfect linear fit. No causal mechanism or representative sampling is asserted.
- paired.csv: five unique fictional unit labels, before/after measurements in the same arbitrary units. Differences are X minus Y. Pairing is specified; independent units and a normal-difference model are teaching assumptions, not established by the toy values.

All three files have no missing entries or exact duplicate rows. The website Verify Your Results page gives the complete tables, methods, numerical results, manual/spreadsheet/Python/R instructions and interpretation limits. No network import/upload service was added; download locally and use the existing CSV selector.
