import type { ColumnProfile, DatasetProfile, Diagnostic } from "@/types/dataset";
type Counts = Pick<
  DatasetProfile,
  "rows" | "missing" | "totalCells" | "rowsWithMissing" | "duplicates"
>;
export function datasetDiagnostics(p: Counts): Diagnostic[] {
  const result: Diagnostic[] = [];
  if (p.missing)
    result.push({
      id: "missing",
      title: "Some observations are incomplete",
      observed:
        p.missing +
        " of " +
        p.totalCells +
        " cells are blank or whitespace-only, across " +
        p.rowsWithMissing +
        " rows.",
      why: "Missingness may change which observations enter an analysis and could affect representativeness.",
      investigate:
        "Ask how these values became missing. Compare who or what has missing measurements before excluding rows.",
      limitation:
        "Blank cells alone cannot identify the missing-data mechanism. Tokens such as NA remain literal values.",
    });
  if (p.duplicates)
    result.push({
      id: "duplicates",
      title: "Exact row repetitions",
      observed:
        p.duplicates + " excess row occurrences exactly repeat an earlier parsed row.",
      why: "Repeated records could unintentionally give some observations extra weight.",
      investigate:
        "Check source identifiers and collection procedures. Decide whether these are repeated events or accidental copies.",
      limitation:
        "Identical values can be legitimate. Exact comparison does not detect near-duplicates.",
    });
  if (p.rows < 30)
    result.push({
      id: "small",
      title: "A small dataset needs context",
      observed: "The file contains " + p.rows + " data rows.",
      why: "A small dataset can leave estimates sensitive to individual observations.",
      investigate:
        "Consider the research question, sampling design, and how much uncertainty is acceptable.",
      limitation:
        "The 30-row prompt is an educational heuristic, not a minimum valid sample size or a power calculation. Rows may not be independent.",
    });
  return result;
}
export function columnDiagnostics(c: ColumnProfile): Diagnostic[] {
  const result: Diagnostic[] = [];
  const add = (
    rule: string,
    title: string,
    observed: string,
    why: string,
    investigate: string,
    limitation: string,
  ) =>
    result.push({
      id: rule + "-" + c.id,
      columnId: c.id,
      title,
      observed,
      why,
      investigate,
      limitation,
    });
  if (c.constant)
    add(
      "constant",
      "No observed variation",
      "Exactly one nonmissing raw value occurs in this column.",
      "A constant column cannot explain variation within these observations.",
      "Check whether this is a shared condition, metadata, or an entry problem.",
      "A constant value may still provide useful context; missing cells are not treated as a second value.",
    );
  if (c.identifier)
    add(
      "identifier",
      "This may be an identifier",
      c.identifierReasons.join(" "),
      "Labels and identifiers generally should not be treated as continuous measurements.",
      "Read the codebook and decide whether the values label observations or measure a quantity.",
      "This is a heuristic, not proof that the column is an identifier. Original strings are preserved.",
    );
  if (c.type === "mixed")
    add(
      "mixed",
      "Entries do not share one recognized type",
      c.evidence.numeric +
        " numeric, " +
        c.evidence.date +
        " ISO-date, " +
        c.evidence.boolean +
        " boolean, and " +
        (c.evidence.text +
          c.evidence.protected +
          c.evidence.invalidDates +
          c.evidence.invalidNumbers) +
        " other/protected entries were observed.",
      "Different formats may reflect inconsistent entry or meaningful categories.",
      "Inspect the frequency table and source definitions before choosing a numeric view.",
      "A mixed column is not automatically wrong. Numeric views exclude incompatible/protected values; no source value is changed.",
    );
  if (c.evidence.invalidDates)
    add(
      "date",
      "Calendar-like values need checking",
      c.evidence.invalidDates +
        " entries look like ISO dates but do not describe valid calendar dates.",
      "An invalid calendar date cannot be used reliably as a date measurement.",
      "Check the source and date convention.",
      "Only YYYY-MM-DD is recognized; other valid conventions remain text.",
    );
  if (c.evidence.invalidNumbers)
    add(
      "number",
      "Numbers outside available precision",
      c.evidence.invalidNumbers +
        " decimal/scientific entries cannot be represented at available numeric precision.",
      "Converting these entries could overflow or round a nonzero value to zero.",
      "Check units, exponents, and whether a text representation is intended.",
      "JavaScript floating-point arithmetic has finite range and precision.",
    );
  if (c.evidence.whitespace || c.name !== c.name.trim())
    add(
      "spaces",
      "Surrounding whitespace",
      c.evidence.whitespace +
        " nonmissing cells have surrounding whitespace" +
        (c.name !== c.name.trim() ? "; the header does too." : "."),
      "Visually similar categories can remain distinct because their original spaces differ.",
      "Inspect raw values and decide whether the source needs a documented correction.",
      "No trimming is applied to raw values or category counts. Numeric/date/boolean recognition reads trimmed analytical views.",
    );
  const outliers = c.numeric?.outliers;
  if (outliers?.available && outliers.value.count)
    add(
      "outliers",
      "Unusual numeric observations",
      outliers.value.count + " values lie strictly outside the 1.5 × IQR fences.",
      "Unusual values can affect summaries or reveal important events.",
      "Check units and collection context. Compare a robust summary such as the median.",
      "The Type 7 quartiles and IQR rule are descriptive flags, not proof of error or a reason to delete data.",
    );
  if (
    c.type !== "numeric" &&
    c.unique > 1 &&
    c.present >= 10 &&
    c.mostFrequentCount / c.present >= 0.9
  )
    add(
      "imbalance",
      "One category dominates",
      c.mostFrequentCount +
        " of " +
        c.present +
        " nonmissing entries share the most frequent raw value.",
      "Imbalance can matter for some comparisons and may reflect how observations were selected.",
      "Compare the sample with the intended population and study design.",
      "The 90% threshold is a prompt, not an assumption test. Unequal categories can accurately represent a population.",
    );
  if (
    c.numeric &&
    c.numeric.valid &&
    c.numeric.range.available &&
    c.numeric.max.available &&
    c.numeric.min.available
  ) {
    const scale = Math.max(Math.abs(c.numeric.max.value), Math.abs(c.numeric.min.value));
    if (
      !c.numeric.mean.available ||
      scale >= 1e15 ||
      (scale > 1e9 && c.numeric.range.value / scale < 1e-9)
    )
      add(
        "precision",
        "Numeric precision deserves care",
        "These values have extreme magnitudes or very small relative variation.",
        "Floating-point precision can limit reliable digits.",
        "Review units and confirm important results with an appropriate independent tool.",
        "Stable calculations reduce, but do not eliminate, finite-precision limitations.",
      );
  }
  return result;
}
