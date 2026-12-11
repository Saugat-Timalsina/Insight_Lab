import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { loadAnalysis, bindClaim, evaluate } from "../helpers/evidence";
test("loaded registry, applied findings, traceability and expanded assertions remain accessible at all widths", async ({
  page,
}) => {
  test.setTimeout(90000);
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    await loadAnalysis(page);
    await bindClaim(page);
    await evaluate(page);
    for (const text of [
      "Research-design and causal reasoning",
      "Dataset source, representation and coverage",
      "Statistical meanings, group scope and prediction",
      "Session evidence registry (1 records)",
      "Evidence-to-claim traceability",
    ])
      await page.getByText(text, { exact: true }).click();
    await page
      .locator(".evidence-results")
      .getByText("Computed estimates, intervals and applied configuration", {
        exact: true,
      })
      .click();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    ).toBe(true);
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze()
      ).violations,
    ).toEqual([]);
    await page
      .getByRole("button", { name: "Reset claim, design and reflections", exact: true })
      .click();
    await expect(page.getByLabel("Research question", { exact: true })).toHaveValue("");
    await expect(page.getByTestId("evidence-results")).toHaveCount(0);
  }
});
