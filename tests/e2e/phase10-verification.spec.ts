import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import { loadAnalysis, bindClaim, evaluate } from "../helpers/evidence";
const modules = [
  "dataset-doctor",
  "visualization-studio",
  "statistics-lab",
  "evidence-checker",
  "bias-explorer",
  "research-readiness",
];
async function navigate(page: Page, path: string) {
  const width = page.viewportSize()!.width;
  if (width < 1000) {
    await page.locator(".menu-toggle").click();
    await page.locator(`.mobile-nav a[href="/${path}"]`).click();
  } else {
    await page.locator(".lab-menu > summary").click();
    await page.locator(`.lab-dropdown a[href="/${path}"]`).click();
  }
  await expect(page.locator("main h1")).toHaveText(
    {
      "dataset-doctor": "Dataset Doctor",
      "visualization-studio": "Visualization Studio",
      "statistics-lab": "Statistics Lab",
      "evidence-checker": "Evidence Checker",
      "bias-explorer": "Bias Explorer",
      "research-readiness": "Research Readiness",
    }[path]!,
  );
}
for (const width of [320, 390, 768, 1440])
  test(`Phase 10: readable loaded workspaces and native disclosures at ${width}px`, async ({
    page,
  }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width, height: 1000 });
    await loadAnalysis(page);
    await bindClaim(page);
    await evaluate(page);
    for (const path of modules) {
      await navigate(page, path);
      const guide = page.locator(".workspace-wayfinding");
      await expect(guide).toBeVisible();
      await expect(
        guide.getByRole("link", { name: /Verify your results/ }),
      ).toBeVisible();
      await expect(guide.locator("p")).toHaveCSS("font-size", "16px");
      if (path === "dataset-doctor")
        await expect(page.locator(".dataset-diagnostics > p:not(.eyebrow)")).toHaveCSS(
          "font-size",
          "16px",
        );
      if (path === "visualization-studio")
        await expect(page.getByTestId("chart-status")).toHaveCSS("font-size", "16px");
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
      const details = page
        .locator("main details")
        .filter({ has: page.locator("summary") })
        .first();
      if (await details.count()) {
        const summary = details.locator(":scope > summary");
        const previous = await details.evaluate((e) => (e as HTMLDetailsElement).open);
        await summary.focus();
        await page.keyboard.press("Enter");
        await expect
          .poll(() => details.evaluate((e) => (e as HTMLDetailsElement).open))
          .toBe(!previous);
        await page.keyboard.press("Enter");
      }
    }
    await navigate(page, "dataset-doctor");
    await expect(page.getByTestId("row-count")).toHaveText("48");
  });
test("Phase 10: transparent resources, links and keyboard navigation", async ({
  page,
  browserName,
}) => {
  test.setTimeout(60000);
  for (const path of ["/testing", "/verify", "/project-workflow"]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator("main h1")).toBeVisible();
    await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
    await expect(
      page.getByRole("link", { name: "Skip to content", exact: true }),
    ).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("main")).toBeFocused();
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze()
      ).violations,
    ).toEqual([]);
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      ).toBe(true);
    }
  }
  await page.goto("/testing");
  await expect(page.locator("main")).toContainText("Engineering verification");
  await expect(page.locator("main")).toContainText("Numerical validation");
  await expect(page.locator("main")).toContainText("Expert statistical review");
  await expect(page.locator("main")).toContainText("Educational effectiveness");
  await page
    .getByRole("navigation", { name: "Verification resources" })
    .getByRole("link", { name: "Verify your results", exact: true })
    .click();
  await expect(page).toHaveURL(/\/verify$/);
  const summary = page.locator("#measurements summary");
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#measurements pre").first()).toBeVisible();
  await page
    .getByRole("navigation", { name: "Verification resources" })
    .getByRole("link", { name: "A student research workflow" })
    .click();
  await expect(page.locator(".verification-steps > li")).toHaveCount(10);
  await expect(page.locator("main")).toContainText("not official DataJam requirements");
});
test("Phase 10: downloadable worked datasets reproduce through real browser workers", async ({
  page,
}) => {
  test.setTimeout(60000);
  for (const [id, method] of [
    ["measurements", "descriptive"],
    ["shade", "pearson"],
    ["paired", "paired"],
  ] as const) {
    const file = await readFile(`public/verification/${id}.csv`);
    const response = await page.request.get(`/verification/${id}.csv`);
    expect(await response.body()).toEqual(file);
    await page.goto("/statistics-lab");
    await page.getByLabel("Local CSV file", { exact: true }).setInputFiles({
      name: "original-verified.csv",
      mimeType: "text/csv",
      buffer: file,
    });
    await page.getByLabel("Statistical method", { exact: true }).selectOption(method);
    await page.getByLabel("X measurement", { exact: true }).selectOption("c1");
    if (method !== "descriptive")
      await page.getByLabel("Y measurement", { exact: true }).selectOption("c2");
    if (method === "paired") {
      await page
        .getByLabel("Unique unit ID for pairing", { exact: true })
        .selectOption("c0");
      await page
        .getByLabel("Comparison structure", { exact: true })
        .selectOption("paired");
    }
    await page.getByLabel("Study design", { exact: true }).selectOption("observational");
    await page
      .getByLabel("Independence between units", { exact: true })
      .selectOption("independent");
    await page
      .getByLabel("Sampling approach", { exact: true })
      .selectOption("probability");
    for (const c of await page.locator(".stats-confirmations input").all())
      await c.check();
    await page.getByRole("button", { name: "Run analysis", exact: true }).click();
    await expect(page.getByTestId("analysis-status")).toHaveText("Analysis ready.");
    const expected =
      id === "measurements" ? "1.633" : id === "shade" ? "-0.9429" : "-1.6";
    await expect(page.getByTestId("statistical-results")).toContainText(expected);
  }
});
test("Phase 10: verification navigation retains the accepted dataset without leaking or storing canaries", async ({
  page,
}) => {
  test.setTimeout(60000);
  const canary = "PHASE10_PRIVATE_4ce92",
    leaks: string[] = [];
  let datasetWorkers = 0;
  page.on("request", (r) => {
    if (JSON.stringify([r.url(), r.headers(), r.postData()]).includes(canary))
      leaks.push("request");
  });
  page.on("console", (m) => {
    if (m.text().includes(canary)) leaks.push("console");
  });
  page.on("websocket", () => leaks.push("websocket"));
  page.on("worker", () => {
    datasetWorkers++;
  });
  await page.goto("/dataset-doctor");
  await page.getByLabel("Local CSV file", { exact: true }).setInputFiles({
    name: `${canary}.csv`,
    mimeType: "text/csv",
    buffer: Buffer.from(`name,x\n${canary},2\nother,4`),
  });
  await expect(page.getByTestId("row-count")).toHaveText("2");
  const initial = datasetWorkers;
  expect(initial).toBe(1);
  await page
    .locator(".workspace-wayfinding")
    .getByRole("link", { name: /Verify your results/ })
    .click();
  await expect(page.locator("main h1")).toHaveText("Verify your results");
  await page
    .getByRole("navigation", { name: "Verification resources" })
    .getByRole("link", { name: "Testing and verification", exact: true })
    .click();
  await page
    .getByRole("navigation", { name: "Verification resources" })
    .getByRole("link", { name: "A student research workflow" })
    .click();
  await page
    .locator(".verification-steps")
    .getByRole("link", { name: "Open Dataset Doctor" })
    .click();
  await expect(page.getByTestId("row-count")).toHaveText("2");
  expect(datasetWorkers).toBe(initial);
  expect(leaks).toEqual([]);
  expect(
    await page.evaluate(() => ({
      local: localStorage.length,
      session: sessionStorage.length,
      cookies: document.cookie,
    })),
  ).toEqual({ local: 0, session: 0, cookies: "" });
});
