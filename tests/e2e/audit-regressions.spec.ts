import { test, expect, type Page } from "@playwright/test";
import { loadAnalysis, bindClaim, evidenceCsv } from "../helpers/evidence";
async function holdReplies(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as {
      auditHold: string;
      auditHeld: (() => void)[];
      auditRelease: () => void;
    };
    w.auditHold = "";
    w.auditHeld = [];
    const Native = Worker;
    window.Worker = class extends Native {
      set onmessage(handler: ((this: Worker, ev: MessageEvent) => unknown) | null) {
        super.onmessage = (e) => {
          if (w.auditHold === e.data.kind) {
            // Retain cloned payloads, not a native event tied to a terminated worker.
            const data = structuredClone(e.data);
            w.auditHeld.push(() =>
              handler?.call(this, new MessageEvent("message", { data })),
            );
          } else handler?.call(this, e);
        };
      }
    };
    w.auditRelease = () => {
      w.auditHold = "";
      w.auditHeld.splice(0).forEach((f) => f());
    };
  });
}
async function toStats(page: Page) {
  await loadAnalysis(page);
  await page.locator(".desktop-nav .lab-menu summary").click();
  await page.locator('.desktop-nav a[href="/statistics-lab"]').click();
  await expect(page.getByLabel("Statistical method", { exact: true })).toBeVisible();
}
test("A8-01 statistics: a pending result cannot become current after a draft edit", async ({
  page,
}) => {
  await holdReplies(page);
  await toStats(page);
  await page.getByLabel("Statistical method", { exact: true }).selectOption("pearson");
  await page.getByLabel("X measurement", { exact: true }).selectOption("c2");
  await page.getByLabel("Y measurement", { exact: true }).selectOption("c3");
  await page.evaluate(
    () => ((window as unknown as { auditHold: string }).auditHold = "result"),
  );
  await page.getByRole("button", { name: "Run analysis", exact: true }).click();
  await page.waitForFunction(
    () => (window as unknown as { auditHeld: unknown[] }).auditHeld.length === 1,
  );
  await page.getByLabel("Confidence level", { exact: true }).selectOption("0.99");
  await page.evaluate(() =>
    (window as unknown as { auditRelease: () => void }).auditRelease(),
  );
  await expect(page.getByTestId("analysis-status")).toContainText("stale");
  await page
    .getByRole("link", {
      name: "Review this applied result in Evidence Checker",
      exact: true,
    })
    .click();
  await expect(
    page.getByLabel("Analysis evidence revision", { exact: true }),
  ).toBeVisible();
  const labels = await page
    .getByLabel("Analysis evidence revision", { exact: true })
    .evaluate((el: HTMLSelectElement) =>
      Array.from(el.options, (option) => option.textContent ?? ""),
    );
  expect(labels.length).toBeGreaterThan(1);
  expect(labels.filter((t) => t.includes("current"))).toEqual([]);
});
async function chart(page: Page) {
  await loadAnalysis(page);
  await page
    .getByRole("link", { name: "Open Visualization Studio", exact: true })
    .click();
  await expect(page.getByTestId("chart-status")).toContainText("Chart ready.");
  await page.getByText("Title and axis labels", { exact: true }).click();
}
test("A8-01 chart: a pending chart cannot become current after a newer draft edit", async ({
  page,
}) => {
  await holdReplies(page);
  await chart(page);
  await page.evaluate(
    () => ((window as unknown as { auditHold: string }).auditHold = "chart"),
  );
  await page.getByLabel("Chart title", { exact: true }).fill("Applied audit title");
  await page.getByRole("button", { name: "Build chart", exact: true }).click();
  await page.waitForFunction(
    () => (window as unknown as { auditHeld: unknown[] }).auditHeld.length === 1,
  );
  await page.getByLabel("Chart title", { exact: true }).fill("New unapplied audit title");
  await page.evaluate(() =>
    (window as unknown as { auditRelease: () => void }).auditRelease(),
  );
  await expect(page.getByTestId("chart-status")).toContainText("Settings changed");
  await page.getByRole("link", { name: "Trace chart evidence", exact: true }).click();
  await expect(
    page.getByLabel("Optional chart evidence revision", { exact: true }),
  ).toBeVisible();
  const labels = await page
    .getByLabel("Optional chart evidence revision", { exact: true })
    .evaluate((el: HTMLSelectElement) =>
      Array.from(el.options, (option) => option.textContent ?? ""),
    );
  expect(labels.length).toBeGreaterThan(1);
  expect(labels.filter((t) => t.includes("current"))).toEqual([]);
});
test("A8-02: delayed PNG export is discarded after editing and reverting settings", async ({
  page,
}) => {
  await chart(page);
  await page.evaluate(() => {
    const native = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (cb, ...args) {
      return native.call(
        this,
        (blob) =>
          ((window as unknown as { releaseAuditPNG: () => void }).releaseAuditPNG = () =>
            cb(blob)),
        ...args,
      );
    };
  });
  let downloads = 0;
  page.on("download", () => downloads++);
  await page.getByRole("button", { name: "Download PNG image", exact: true }).click();
  await page.waitForFunction(
    () => !!(window as unknown as { releaseAuditPNG?: () => void }).releaseAuditPNG,
  );
  await page.getByLabel("Chart title", { exact: true }).fill("Changed while converting");
  await page.getByLabel("Chart title", { exact: true }).fill("");
  await page.evaluate(() =>
    (window as unknown as { releaseAuditPNG: () => void }).releaseAuditPNG(),
  );
  await expect(
    page.getByRole("button", { name: "Download PNG image", exact: true }),
  ).toBeEnabled();
  await page.waitForTimeout(200);
  expect(downloads).toBe(0);
});
test("A8-03: contradictory sample scope cannot hide a population review or defense prompt", async ({
  page,
}) => {
  await loadAnalysis(page, evidenceCsv, "original-audit-scope.csv");
  await bindClaim(page);
  await page.getByLabel("Claim category", { exact: true }).selectOption("population");
  await page
    .getByRole("link", {
      name: "Continue to Research Readiness with these session outputs",
      exact: true,
    })
    .count()
    .then(async (count) => {
      if (!count) {
        await page.locator(".desktop-nav .lab-menu summary").click();
        await page.locator('.desktop-nav a[href="/research-readiness"]').click();
      } else
        await page
          .getByRole("link", {
            name: "Continue to Research Readiness with these session outputs",
            exact: true,
          })
          .click();
    });
  await page
    .getByRole("button", {
      name: "Link current question and selected outputs",
      exact: true,
    })
    .click();
  await page
    .locator(".readiness-dimension > summary")
    .filter({ hasText: "Evidence and interpretation" })
    .click();
  const c = page.getByTestId("RR-E3");
  await expect(c.locator(".readiness-status")).not.toHaveText("Not applicable");
  await c.locator("summary").click();
  await expect(c).toContainText("Current: applicable");
  await expect(
    page.getByLabel("What justifies applying these results beyond the included sample?", {
      exact: true,
    }),
  ).toBeVisible();
});
