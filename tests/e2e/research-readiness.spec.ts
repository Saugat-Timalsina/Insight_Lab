import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import { loadAnalysis, bindClaim, evaluate, evidenceCsv } from "../helpers/evidence";
async function go(page: Page, path: string) {
  const desktop = page.locator(".desktop-nav");
  if (await desktop.isVisible()) {
    await desktop.locator(".lab-menu summary").click();
    await desktop.locator(`a[href="${path}"]`).click();
  } else {
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await page.locator(`#mobile-navigation a[href="${path}"]`).click();
  }
}
async function ready(page: Page) {
  await loadAnalysis(page);
  await bindClaim(page);
  await page
    .getByRole("link", { name: "Open Visualization Studio", exact: true })
    .click();
  await expect(page.getByTestId("chart-status")).toContainText("Chart ready.");
  await page.getByRole("link", { name: "Trace chart evidence", exact: true }).click();
  const chart = page.getByLabel("Optional chart evidence revision", { exact: true });
  await chart.selectOption((await chart.locator("option").last().getAttribute("value"))!);
  await page.getByLabel(/^I confirm that the structured category/).check();
  await evaluate(page);
  await page
    .getByRole("link", {
      name: "Continue to Research Readiness with these session outputs",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", {
      name: "Link current question and selected outputs",
      exact: true,
    })
    .click();
  await expect(page.locator(".readiness-trace-grid .readiness-status")).toHaveText([
    "current",
    "current",
    "current",
    "current",
  ]);
}
async function addJournal(page: Page, kind: string, text: string) {
  await page.getByLabel("Journal entry kind", { exact: true }).selectOption(kind);
  await page.getByLabel("Your journal entry", { exact: true }).fill(text);
  await page.getByRole("button", { name: "Add journal entry", exact: true }).click();
}
test("complete actual six-module workflow retains actual evaluation, learner reviews and explicit stale context", async ({
  page,
}) => {
  test.setTimeout(90000);
  await ready(page);
  await go(page, "/bias-explorer");
  await expect(page.locator(".bias-run-status")).toHaveText("Results ready.");
  await page.getByRole("button", { name: "Reset experiment", exact: true }).click();
  await expect(page.locator(".bias-run-status")).toHaveText("Results ready.");
  await go(page, "/research-readiness");
  await expect(page.locator(".readiness-trace-grid .readiness-status")).toHaveText([
    "current",
    "current",
    "current",
    "current",
  ]);

  await page
    .getByLabel("Project title", { exact: true })
    .fill("Original research review");
  await addJournal(
    page,
    "conclusion",
    "My provisional sample conclusion, with limitations still unresolved.",
  );
  await page
    .locator(".readiness-dimension > summary")
    .filter({ hasText: "Question and objectives" })
    .click();
  const q = page.getByTestId("RR-Q1");
  await q.locator("summary").click();
  await q
    .getByLabel("Review reason for RR-Q1", { exact: true })
    .fill("Reviewed the specific sample question and identity.");
  await q.getByRole("button", { name: "Save review for RR-Q1", exact: true }).click();
  await expect(q.locator(".readiness-status")).toHaveText("Student reviewed");
  await expect(page.locator(".readiness-overview")).toContainText("1 of 24");
  await page
    .getByRole("button", { name: "Generate report preview", exact: true })
    .click();
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download JSON report", exact: true }).click();
  const report = JSON.parse(await readFile((await (await file).path())!, "utf8"));
  expect(report.computed.evaluation.status).toBe("current");
  expect(report.computed.evaluation.findings).toHaveLength(30);
  expect(report.computed.outputs).toHaveLength(2);
  expect(
    report.computed.outputs.find((r: { kind: string }) => r.kind === "analysis").analysis
      .counts.included,
  ).toBe(48);
  expect(JSON.stringify(report)).not.toContain("includedRows");
  expect(report.reflections.journal[0].origin).toBe("student-authored");
  await page
    .getByText("Shared question, population, design and measurement/source assertions", {
      exact: true,
    })
    .click();
  await page
    .getByLabel("Research question", { exact: true })
    .fill("A different research question");
  await expect(q.locator(".readiness-stale")).toContainText("stale");
  await expect(page.locator(".readiness-trace-grid .readiness-status")).toHaveText([
    "stale",
    "stale",
    "stale",
    "stale",
  ]);
  await expect(page.getByTestId("readiness-report-preview")).toContainText(
    "Preview is historical",
  );
  await page
    .getByRole("button", {
      name: "Link current question and selected outputs",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("region", { name: "Project context changed", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", {
      name: "Confirm rebind and clear dependent responses",
      exact: true,
    })
    .click();
  await expect(page.locator(".readiness-journal-list")).toContainText(
    "Historical context: not transferred",
  );
  await expect(page.locator(".readiness-trace-grid .readiness-status").last()).toHaveText(
    "missing",
  );
  await go(page, "/dataset-doctor");
  await page.getByLabel("Local CSV file", { exact: true }).setInputFiles({
    name: "replacement.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(evidenceCsv),
  });
  await expect(page.getByTestId("row-count")).toBeVisible();
  await go(page, "/research-readiness");
  await expect(
    page.locator(".readiness-trace-grid .readiness-status").first(),
  ).toHaveText("stale");
  await expect(page.locator(".readiness-journal-list")).toContainText(
    "provisional sample conclusion",
  );
});
test("changed analysis settings invalidate linked evidence without silently adopting a newer revision", async ({
  page,
}) => {
  test.setTimeout(90000);
  await ready(page);
  await go(page, "/statistics-lab");
  await page.getByLabel("Statistical method", { exact: true }).selectOption("spearman");
  await go(page, "/research-readiness");
  await expect(page.locator(".readiness-trace-grid .readiness-status").nth(2)).toHaveText(
    "stale",
  );
  await expect(page.locator(".readiness-trace-grid")).toContainText(
    /settings|draft|configuration/i,
  );
  await expect(page.locator(".readiness-trace-grid .readiness-status").last()).toHaveText(
    "stale",
  );
});
test("isolated synthetic project can be reviewed and exported without overwriting accepted research", async ({
  page,
}) => {
  test.setTimeout(90000);
  await ready(page);
  await page.getByLabel("Project title", { exact: true }).fill("Keep my real project");
  await addJournal(page, "decision", "Keep my independent decision");
  await page
    .getByRole("button", { name: "Open isolated synthetic project", exact: true })
    .click();
  await expect(page.getByTestId("readiness-demo")).toBeVisible();
  await expect(page.locator(".readiness-trace-grid .readiness-status")).toHaveText([
    "current",
    "current",
    "current",
    "current",
  ]);
  await addJournal(
    page,
    "remaining-question",
    "How should the toy missingness be investigated?",
  );
  await page
    .locator(".readiness-dimension > summary")
    .filter({ hasText: "Question and objectives" })
    .click();
  const q = page.getByTestId("RR-Q3");
  await q.locator("summary").click();
  await q
    .getByLabel("Decision for RR-Q3", { exact: true })
    .selectOption("not-applicable");
  await q
    .getByLabel("Review reason for RR-Q3", { exact: true })
    .fill("This is an exploratory fictional association question.");
  await q.getByRole("button", { name: "Save review for RR-Q3", exact: true }).click();
  await expect(q.locator(".readiness-status")).toHaveText("Not applicable");
  const first = page.locator(".readiness-prompt").first();
  await first.locator("textarea").fill("My own explanation of the toy question.");
  await first.getByRole("checkbox").check();
  for (const name of [
    "Download JSON report",
    "Download TEXT report",
    "Download CSV report",
    "Download manifest JSON",
  ]) {
    const event = page.waitForEvent("download");
    await page.getByRole("button", { name, exact: true }).click();
    const d = await event;
    expect(d.suggestedFilename()).toMatch(/^insightlab-synthetic-readiness/);
    const text = await readFile((await d.path())!, "utf8");
    expect(text).not.toContain("includedRows");
    expect(text).not.toContain("excludedRows");
    expect(text).toContain("1.0");
  }
  await page
    .getByRole("button", { name: "Reset isolated demonstration review", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: "Confirm reset isolated demonstration review",
      exact: true,
    })
    .click();
  await expect(page.locator(".readiness-journal-list article")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Your research workspace", exact: true })
    .click();
  await expect(page.getByLabel("Project title", { exact: true })).toHaveValue(
    "Keep my real project",
  );
  await expect(page.locator(".readiness-journal-list")).toContainText(
    "Keep my independent decision",
  );
  await expect(page.locator(".readiness-trace-grid .readiness-status")).toHaveText([
    "current",
    "current",
    "current",
    "current",
  ]);
});
for (const width of [1440, 390, 320])
  test(`empty and expanded synthetic readiness pass full axe and reflow at ${width}px`, async ({
    page,
  }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/research-readiness");
    await expect(page.locator(".readiness-overview-stat strong")).toHaveText("—");
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze()
      ).violations,
    ).toEqual([]);
    await page
      .getByRole("button", { name: "Open isolated synthetic project", exact: true })
      .click();
    for (const d of await page.locator(".readiness-dimension > summary").all())
      await d.click();
    for (const c of await page.locator(".readiness-criterion > details > summary").all())
      await c.click();
    await page
      .getByText("Computed module summaries and selected configurations", { exact: true })
      .click();
    await page
      .getByRole("button", { name: "Generate report preview", exact: true })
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
      .getByRole("region", { name: "Complete research report preview", exact: true })
      .focus();
    await expect(
      page.getByRole("region", { name: "Complete research report preview", exact: true }),
    ).toBeFocused();
  });
test("loaded actual readiness remains accessible at desktop and mobile widths", async ({
  page,
}) => {
  test.setTimeout(120000);
  await ready(page);
  await page
    .getByText("Shared question, population, design and measurement/source assertions", {
      exact: true,
    })
    .click();
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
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
  }
});
test("keyboard review controls, confirmed reset, reload and print preview preserve lifecycle boundaries", async ({
  page,
  browserName,
}) => {
  await page.goto("/research-readiness");
  await page
    .getByRole("button", { name: "Open isolated synthetic project", exact: true })
    .focus();
  await page.keyboard.press("Enter");
  const summary = page.locator(".readiness-dimension summary").first();
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".readiness-dimension").first()).toHaveAttribute("open");
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
  await expect(page.getByTestId("RR-Q1").locator("summary")).toBeFocused();
  await page
    .getByRole("button", { name: "Generate report preview", exact: true })
    .click();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByTestId("readiness-report-preview")).toBeVisible();
  await expect(page.locator("#journal")).toBeHidden();
  await page.emulateMedia({ media: "screen" });
  await page
    .getByRole("button", { name: "Your research workspace", exact: true })
    .click();
  await page
    .getByLabel("Project title", { exact: true })
    .pressSequentially("A session-only title");
  await expect(page.getByLabel("Project title", { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Generate report preview", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Reset readiness workspace", exact: true })
    .click();
  await page.getByRole("button", { name: "Keep current work", exact: true }).click();
  await expect(page.getByLabel("Project title", { exact: true })).toHaveValue(
    "A session-only title",
  );
  await page
    .getByRole("button", { name: "Reset readiness workspace", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirm reset readiness workspace", exact: true })
    .click();
  await expect(page.getByLabel("Project title", { exact: true })).toHaveValue("");
  await expect(page.getByTestId("readiness-report-preview")).toHaveCount(0);
  await page.getByLabel("Project title", { exact: true }).fill("Lost on refresh");
  await page.reload();
  await expect(page.getByLabel("Project title", { exact: true })).toHaveValue("");
});
test("private project text stays out of network, workers, console and storage; exports stay inert and revoke URLs", async ({
  page,
}) => {
  const canary = "READINESS_PRIVATE_7_e8f40",
    leaks: string[] = [],
    external: string[] = [];
  page.on("request", (r) => {
    if (JSON.stringify([r.url(), r.headers(), r.postData()]).includes(canary))
      leaks.push(r.url());
    if (!r.url().startsWith("http://127.0.0.1:3100") && !r.url().startsWith("blob:"))
      external.push(r.url());
  });
  page.on("console", (m) => {
    if (m.text().includes(canary)) leaks.push(m.text());
  });
  page.on("websocket", (s) => leaks.push(s.url()));
  await page.addInitScript((canary) => {
    const w = window as unknown as {
      privateInWorker?: boolean;
      created?: number;
      revoked?: number;
    };
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (message, options) {
      if (JSON.stringify(message).includes(canary)) w.privateInWorker = true;
      return Reflect.apply(post, this, [message, options ?? []]);
    };
    const create = URL.createObjectURL,
      revoke = URL.revokeObjectURL;
    URL.createObjectURL = (obj) => {
      w.created = (w.created ?? 0) + 1;
      return create(obj);
    };
    URL.revokeObjectURL = (url) => {
      w.revoked = (w.revoked ?? 0) + 1;
      revoke(url);
    };
  }, canary);
  await page.goto("/research-readiness");
  await page
    .getByRole("button", { name: "Open isolated synthetic project", exact: true })
    .click();
  await page
    .getByText("Project information and research reflections", { exact: true })
    .click();
  await page
    .getByLabel("Project title", { exact: true })
    .fill('=HYPERLINK("' + canary + '")');
  await page
    .getByLabel("Research reflection", { exact: true })
    .fill('<img src=x onerror="window.readinessExecuted=true">' + canary);
  await addJournal(page, "decision", "<script>" + canary + "</script>");
  await page.locator(".readiness-prompt textarea").first().fill(canary);
  await page
    .getByRole("button", { name: "Generate report preview", exact: true })
    .click();
  const event = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download CSV report", exact: true }).click();
  const download = await event,
    text = await readFile((await download.path())!, "utf8");
  expect(text).toContain("'=HYPERLINK");
  expect(download.suggestedFilename()).toBe("insightlab-synthetic-readiness.csv");
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { revoked?: number }).revoked ?? 0),
    )
    .toBe(1);
  expect(
    await page.evaluate(() => ({
      local: localStorage.length,
      session: sessionStorage.length,
      cookie: document.cookie,
      executed:
        (window as unknown as { readinessExecuted?: boolean }).readinessExecuted ?? false,
      worker:
        (window as unknown as { privateInWorker?: boolean }).privateInWorker ?? false,
    })),
  ).toEqual({ local: 0, session: 0, cookie: "", executed: false, worker: false });
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([]);
  expect(leaks).toEqual([]);
  expect(external).toEqual([]);
});
test("all six module links resolve and documentation reports available implementation", async ({
  page,
}) => {
  await page.goto("/docs");
  const table = page.getByRole("table", {
    name: "Module development status",
    exact: true,
  });
  await expect(table.locator("tbody tr")).toHaveCount(6);
  for (const row of await table.locator("tbody tr").all())
    await expect(row).toContainText("Available");
  await table.getByRole("link", { name: "Research Readiness", exact: true }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Research Readiness", exact: true }),
  ).toBeVisible();
});
test("confirmed session clear releases all actual project and evidence state, while cancellation preserves it", async ({
  page,
}) => {
  test.setTimeout(90000);
  await ready(page);
  await page
    .getByLabel("Project title", { exact: true })
    .fill("Clear this project explicitly");
  await addJournal(page, "decision", "Clear this journal explicitly");
  await page.getByRole("button", { name: "Clear session", exact: true }).click();
  await page.getByRole("button", { name: "Keep session", exact: true }).click();
  await expect(page.getByLabel("Project title", { exact: true })).toHaveValue(
    "Clear this project explicitly",
  );
  await page.getByRole("button", { name: "Clear session", exact: true }).click();
  await page.getByRole("button", { name: "Confirm clear session", exact: true }).click();
  await expect(page.getByLabel("Project title", { exact: true })).toHaveValue("");
  await expect(page.locator(".readiness-journal-list article")).toHaveCount(0);
  await expect(page.locator(".readiness-trace-grid .readiness-status")).toHaveText([
    "missing",
    "missing",
    "missing",
    "missing",
  ]);
});
