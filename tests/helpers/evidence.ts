import { expect, type Page } from "@playwright/test";
export const evidenceCsv =
  "unit,group,x,y\n" +
  Array.from(
    { length: 48 },
    (_, i) =>
      `u${i + 1},${["A", "B", "C"][i % 3]},${(i % 7) + 1},${2 * ((i % 7) + 1) + (i % 3) - 1}`,
  ).join("\n");
export async function loadAnalysis(
  page: Page,
  text = evidenceCsv,
  name = "original-evidence-fixture.csv",
) {
  await page.goto("/statistics-lab");
  await page
    .getByLabel("Local CSV file", { exact: true })
    .setInputFiles({ name, mimeType: "text/csv", buffer: Buffer.from(text) });
  await page.getByLabel("Statistical method", { exact: true }).selectOption("pearson");
  await page.getByLabel("X measurement", { exact: true }).selectOption("c2");
  await page.getByLabel("Y measurement", { exact: true }).selectOption("c3");
  await page.getByLabel("Study design", { exact: true }).selectOption("observational");
  await page
    .getByLabel("Independence between units", { exact: true })
    .selectOption("independent");
  await page.getByLabel("Sampling approach", { exact: true }).selectOption("probability");
  for (const c of await page.locator(".stats-confirmations input").all()) await c.check();
  await page.getByRole("button", { name: "Run analysis", exact: true }).click();
  await expect(page.getByTestId("analysis-status")).toHaveText("Analysis ready.");
  await page
    .getByRole("link", {
      name: "Review this applied result in Evidence Checker",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Evidence Checker", exact: true }),
  ).toBeVisible();
}
export async function bindClaim(page: Page) {
  await page
    .getByLabel("Research question", { exact: true })
    .fill("How do X and Y relate in the included sample?");
  await page
    .getByLabel("Intended population", { exact: true })
    .fill("Recorded participants");
  await page
    .getByLabel("Intended research claim", { exact: true })
    .fill("A positive association in the included observations.");
  const select = page.getByLabel("Analysis evidence revision", { exact: true }),
    value = await select.locator("option").last().getAttribute("value");
  if (!value) throw new Error("No computed analysis revision");
  await select.selectOption(value);
  await page
    .getByRole("button", {
      name: "Use the bound method and variable identities",
      exact: true,
    })
    .click();
  await page.getByLabel("Claimed direction", { exact: true }).selectOption("positive");
  await page.getByLabel(/^I confirm that the structured category/).check();
}
export async function evaluate(page: Page) {
  await page
    .getByRole("button", { name: "Evaluate structured claim", exact: true })
    .click();
  await expect(page.getByTestId("evidence-status")).toContainText("Evaluation ready.");
  await expect(page.getByTestId("evaluation-currency")).toHaveText(
    "Current applied evaluation",
  );
}
