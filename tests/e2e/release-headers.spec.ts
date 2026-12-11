import { test, expect } from "@playwright/test";
test("release response policy permits image exports and all synthetic worker lessons", async ({
  page,
  request,
}) => {
  const violations: string[] = [];
  await page.addInitScript(() => {
    (window as unknown as { releaseViolations: string[] }).releaseViolations = [];
    addEventListener("securitypolicyviolation", (e) =>
      (window as unknown as { releaseViolations: string[] }).releaseViolations.push(
        (e as SecurityPolicyViolationEvent).violatedDirective,
      ),
    );
  });
  for (const route of [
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
    const r = await request.get(route),
      h = r.headers();
    expect(h["content-security-policy"]).toContain("worker-src 'self' blob:");
    expect(h["content-security-policy"]).not.toContain("unsafe-eval");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["referrer-policy"]).toBe("no-referrer");
    expect(h["permissions-policy"]).toContain("camera=()");
  }
  await page.goto("/visualization-studio");
  await page.getByRole("button", { name: "Load Community garden" }).click();
  await expect(page.getByTestId("chart-status")).toContainText("Chart ready.");
  const event = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PNG image", exact: true }).click();
  const download = await event;
  expect(await download.failure()).toBeNull();
  violations.push(
    ...(await page.evaluate(
      () => (window as unknown as { releaseViolations: string[] }).releaseViolations,
    )),
  );
  await page.goto("/bias-explorer");
  await expect(page.locator(".bias-run-status")).toHaveText("Results ready.");
  for (const card of await page.locator(".bias-library-card").all()) {
    await card.click();
    await expect(page.locator(".bias-run-status")).toHaveText("Results ready.");
  }
  violations.push(
    ...(await page.evaluate(
      () => (window as unknown as { releaseViolations: string[] }).releaseViolations,
    )),
  );
  expect(violations).toEqual([]);
});
