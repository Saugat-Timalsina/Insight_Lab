import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const routes = [
  "/",
  "/dataset-doctor",
  "/statistics-lab",
  "/visualization-studio",
  "/bias-explorer",
  "/evidence-checker",
  "/research-readiness",
  "/about",
  "/privacy",
  "/docs",
];
test("public routes and honest status", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const route of routes) {
    expect((await page.goto(route, { waitUntil: "networkidle" }))?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
  }
  await page.goto("/dataset-doctor");
  await expect(page.getByLabel("Local CSV file", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});
test("mobile keyboard navigation", async ({ page, browserName }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
  await expect(page.getByText("Skip to content", { exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  const menu = page.locator(".menu-toggle");
  await menu.focus();
  await page.keyboard.press("Enter");
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await menu.click();
  await page
    .getByRole("navigation", { name: "Mobile navigation" })
    .getByRole("link", { name: "Statistics Lab" })
    .click();
  await expect(page).toHaveURL(/statistics-lab/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Statistics Lab", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
});
test("desktop keyboard dropdown", async ({ page }) => {
  await page.goto("/");
  const trigger = page.locator("summary").first();
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.locator(".lab-dropdown").getByRole("link", { name: /Dataset Doctor/ }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(page.locator(".lab-menu")).not.toHaveAttribute("open");
});
test("responsive reflow and accessibility", async ({ page }) => {
  test.setTimeout(90000);
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ["/", "/dataset-doctor", "/docs"]) {
      await page.goto(route);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
      const scan = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(scan.violations).toEqual([]);
    }
  }
});
test("no external requests or persistent storage", async ({ page }) => {
  const external: string[] = [];
  page.on("request", (r) => {
    if (!r.url().startsWith("http://127.0.0.1:3100") && !r.url().startsWith("data:"))
      external.push(r.url());
  });
  await page.goto("/");
  await page.getByRole("link", { name: "Read the privacy approach" }).click();
  expect(external).toEqual([]);
  expect(
    await page.evaluate(() => ({
      local: localStorage.length,
      session: sessionStorage.length,
      cookies: document.cookie,
    })),
  ).toEqual({ local: 0, session: 0, cookies: "" });
});
test("unknown route returns 404", async ({ page }) => {
  expect((await page.goto("/not-a-module"))?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "A different path, perhaps." }),
  ).toBeVisible();
});
test("production worker and chart integrate", async ({ page }) => {
  test.skip(process.env.INSIGHTLAB_TEST_CHECKS !== "1", "Requires opt-in check build");
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/internal/foundation-check");
  await page.getByRole("button", { name: "Run synthetic check" }).click();
  await expect(page.getByRole("status")).toHaveText(
    "Worker, CSV, and statistics check passed.",
  );
  await expect(page.getByTestId("check-n")).toHaveText("5");
  await expect(page.getByTestId("check-mean")).toHaveText("3");
  await expect(page.getByTestId("check-variance")).toHaveText("2.5");
  await expect(page.locator(".recharts-scatter-symbol")).toHaveCount(5);
  expect(
    (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze()).violations,
  ).toEqual([]);
  expect(errors).toEqual([]);
  // Delay the next real worker script so cancellation is deterministic.
  let workerUrl = "";
  page.on("worker", (w) => {
    workerUrl = w.url();
  });
  await page.getByRole("button", { name: "Run synthetic check" }).click();
  await expect(page.getByRole("status")).toHaveText(
    "Worker, CSV, and statistics check passed.",
  );
  expect(workerUrl).not.toBe("");
  await page.route(workerUrl, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    try {
      await route.continue();
    } catch {
      /* Worker termination can abort the pending script request. */
    }
  });
  await page.getByRole("button", { name: "Run synthetic check" }).click();
  await page.getByRole("button", { name: "Cancel check" }).click();
  await expect(page.getByRole("status")).toHaveText("Check canceled.");
  await page.waitForTimeout(600);
  await expect(page.getByRole("status")).toHaveText("Check canceled.");
  await page.unroute(workerUrl);
  await page.getByRole("button", { name: "Run synthetic check" }).click();
  await expect(page.getByRole("status")).toHaveText(
    "Worker, CSV, and statistics check passed.",
  );
});
test("normal build hides the fixture", async ({ page }) => {
  test.skip(process.env.INSIGHTLAB_TEST_CHECKS === "1", "Opt-in check build");
  expect((await page.goto("/internal/foundation-check"))?.status()).toBe(404);
});
