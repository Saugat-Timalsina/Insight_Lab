import { chromium, expect } from "@playwright/test";
import { writeFile } from "node:fs/promises";
const browser = await chromium.launch(),
  page = await browser.newPage({
    viewport: { width: 720, height: 500 },
    reducedMotion: "reduce",
  }),
  records = [];
try {
  for (const path of [
    "/",
    "/about",
    "/docs",
    "/privacy",
    "/dataset-doctor",
    "/visualization-studio",
    "/bias-explorer",
    "/statistics-lab",
    "/evidence-checker",
    "/research-readiness",
  ]) {
    await page.goto("http://127.0.0.1:3002" + path);
    await expect(page.locator("main h1")).toBeVisible();
    await page.keyboard.press("Tab");
    const skip = await page.locator(":focus").innerText();
    expect(skip).toBe("Skip to content");
    await page.keyboard.press("Enter");
    expect(await page.locator(":focus").evaluate((el) => el.tagName)).toBe("MAIN");
    records.push({ path, skipLink: true, mainFocus: true });
    if (["/", "/about", "/docs", "/privacy"].includes(path))
      for (const width of [1440, 390]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.evaluate(() => scrollTo(0, 0));
        await page.mouse.move(0, 0);
        await page.screenshot({
          path:
            "docs/audit/evidence/screenshots/public-" +
            (path === "/" ? "home" : path.slice(1)) +
            "-" +
            width +
            ".png",
          fullPage: true,
        });
      }
    await page.setViewportSize({ width: 720, height: 500 });
  }
  await page.setViewportSize({ width: 390, height: 1000 });
  await page.goto("http://127.0.0.1:3002/");
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  await menu.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#mobile-navigation")).toBeVisible();
  await page.screenshot({ path: "docs/audit/evidence/screenshots/mobile-menu-390.png" });
  await page.keyboard.press("Escape");
  await expect(page.locator("#mobile-navigation")).toBeHidden();
  await expect(menu).toBeFocused();
  const missing = await page.goto("http://127.0.0.1:3002/internal/foundation-check");
  expect(missing.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "A different path, perhaps.", exact: true }),
  ).toBeVisible();
  await writeFile(
    "work/audit/route-review.json",
    JSON.stringify(
      {
        date: "2026-12-10",
        browser: browser.version(),
        records,
        mobileMenu: { keyboardOpen: true, escapeCloses: true, focusReturned: true },
        normalFixtureHidden: true,
      },
      null,
      2,
    ) + "\n",
  );
} finally {
  await browser.close();
}
