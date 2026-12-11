import { expect } from "@playwright/test";
import {
  statisticalFixture,
  configureStatistics,
  runStatistics,
} from "./statistics-browser.mjs";
export const evidenceScenarios = [
  ["association", "EC-07"],
  ["causal", "EC-17"],
  ["no-effect", "EC-12"],
  ["population", "EC-20"],
  ["small-effect", "EC-13"],
  ["anova-pair", "EC-08"],
  ["stale", "EC-02"],
];
export async function prepareEvidence(page, rows = 48, columns = 6, exact = false) {
  await page.goto("http://127.0.0.1:3002/statistics-lab", { waitUntil: "networkidle" });
  const csv = statisticalFixture(rows, columns, exact);
  await page.getByLabel("Local CSV file", { exact: true }).setInputFiles({
    name: "original-synthetic-evidence-example.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv),
  });
  await configureStatistics(page, "pearson");
  await runStatistics(page);
  await page
    .getByRole("link", {
      name: "Review this applied result in Evidence Checker",
      exact: true,
    })
    .click();
  return { rows, columns, bytes: Buffer.byteLength(csv) };
}
export async function configureEvidenceClaim(
  page,
  { chart = false, longText = false } = {},
) {
  if (chart) {
    await page
      .getByRole("link", { name: "Open Visualization Studio", exact: true })
      .click();
    await expect(page.getByTestId("chart-status")).toContainText("Chart ready.");
    await page.getByRole("link", { name: "Trace chart evidence", exact: true }).click();
  }
  await page
    .getByLabel("Research question", { exact: true })
    .fill("How do the recorded before and after measurements relate?");
  await page
    .getByLabel("Intended population", { exact: true })
    .fill("Fictional recorded participants");
  await page
    .getByLabel("Intended research claim", { exact: true })
    .fill(
      longText
        ? "Original synthetic claim notes. ".repeat(80).slice(0, 2000)
        : "A positive association in the included fictional observations.",
    );
  const analyses = page.getByLabel("Analysis evidence revision", { exact: true });
  await analyses.selectOption(
    await analyses.locator("option").last().getAttribute("value"),
  );
  await page
    .getByRole("button", {
      name: "Use the bound method and variable identities",
      exact: true,
    })
    .click();
  await page.getByLabel("Claimed direction", { exact: true }).selectOption("positive");
  if (chart) {
    const charts = page.getByLabel("Optional chart evidence revision", { exact: true });
    await charts.selectOption(
      await charts.locator("option").last().getAttribute("value"),
    );
  }
  await page
    .getByLabel("Known research limitations", { exact: true })
    .fill(
      longText
        ? "Original limitation notes. ".repeat(100).slice(0, 2000)
        : "Original synthetic data, intended only for demonstrating the local reasoning workflow.",
    );
  await page.getByText("Research-design and causal reasoning", { exact: true }).click();
  for (const [label, value] of [
    ["Study design assertion", "observational"],
    ["Sampling procedure", "probability"],
    ["Independence of research units", "independent"],
    ["Random assignment", "no"],
    ["Potential confounding", "reviewed"],
    ["Reverse causation", "reviewed"],
    ["Selection bias", "reviewed"],
    ["Precision for this research question", "yes"],
    ["Measurement review", "yes"],
  ])
    await page.getByLabel(label, { exact: true }).selectOption(value);
  await page
    .getByText("Dataset source, representation and coverage", { exact: true })
    .click();
  for (const label of [
    "Dataset provenance and collection procedure",
    "Documented sample population",
    "Documented temporal coverage",
    "Documented geographic coverage",
    "Variable definitions, units and measurement limitations",
  ])
    await page
      .getByLabel(label, { exact: true })
      .fill(
        longText
          ? "Original synthetic source metadata. ".repeat(70).slice(0, 2000)
          : "Original fictional example; paired measurements and unique unit labels. Not an empirical study.",
      );
  await page
    .getByLabel("Source documentation review", { exact: true })
    .selectOption("reviewed");
  await page
    .getByText("Statistical meanings, group scope and prediction", { exact: true })
    .click();
  for (const [label, value] of [
    ["P-value interpretation", "model-tail"],
    ["Meaning of a nonsignificant result", "uncertain"],
    ["Confidence interval interpretation", "coverage"],
    ["Practical importance", "context"],
    ["Analysis-selection strategy", "single-planned"],
  ])
    await page.getByLabel(label, { exact: true }).selectOption(value);
  await page
    .getByLabel("Meaningful magnitude threshold in the primary-effect metric", {
      exact: true,
    })
    .fill("0.2");
  await page
    .getByLabel("Magnitude threshold rationale and units", { exact: true })
    .fill(
      "An illustrative criterion for the absolute Pearson coefficient, not a universal importance threshold.",
    );
  await page.getByLabel(/^I confirm that the structured category/).check();
}
export async function runEvidence(page) {
  await page
    .getByRole("button", { name: "Evaluate structured claim", exact: true })
    .click();
  await expect(page.getByTestId("evidence-status")).toContainText("Evaluation ready.");
  await expect(page.getByTestId("evaluation-currency")).toHaveText(
    "Current applied evaluation",
  );
}
