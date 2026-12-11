import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import { loadAnalysis, bindClaim, evaluate, evidenceCsv } from "../helpers/evidence";
test("fresh public-route semantic, reduced-motion, zoom-layout and target-size review", async ({
  page,
}) => {
  test.setTimeout(120000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 720, height: 500 });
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
    await page.goto(path);
    await expect(page.locator("main h1")).toBeVisible();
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
    const small = await page.locator("button").evaluateAll((nodes) =>
      nodes.flatMap((n) => {
        const r = n.getBoundingClientRect(),
          s = getComputedStyle(n);
        return r.width &&
          r.height &&
          s.visibility !== "hidden" &&
          (r.width < 24 || r.height < 24)
          ? [{ text: n.textContent, width: r.width, height: r.height }]
          : [];
      }),
    );
    expect(small).toEqual([]);
    if (path === "/visualization-studio")
      await expect(page.locator("main")).not.toContainText("remains future work");
  }
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/research-readiness");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBe(true);
  await page
    .getByRole("button", { name: "Open isolated synthetic project", exact: true })
    .focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("readiness-demo")).toBeVisible();
});
test("fresh source and research canaries remain local through actual analysis, readiness export and clear", async ({
  page,
}) => {
  test.setTimeout(90000);
  const source = "A8_SOURCE_91ed6",
    learner = "A8_LEARNER_a781d",
    filename = "A8_FILENAME_93df.csv",
    leaks: string[] = [],
    external: string[] = [];
  page.on("request", (r) => {
    if (
      JSON.stringify([r.url(), r.headers(), r.postData()]).includes(source) ||
      JSON.stringify([r.url(), r.headers(), r.postData()]).includes(learner) ||
      r.url().includes(filename)
    )
      leaks.push(r.url());
    if (!r.url().startsWith("http://127.0.0.1:3100") && !r.url().startsWith("blob:"))
      external.push(r.url());
  });
  page.on("console", (m) => {
    if (m.text().includes(source) || m.text().includes(learner)) leaks.push(m.text());
  });
  page.on("websocket", (s) => leaks.push(s.url()));
  await page.addInitScript((learner) => {
    const w = window as unknown as {
      auditLearnerInWorker?: boolean;
      auditURLs: Set<string>;
    };
    w.auditURLs = new Set();
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (message, options) {
      if (JSON.stringify(message).includes(learner)) w.auditLearnerInWorker = true;
      return Reflect.apply(post, this, [message, options ?? []]);
    };
    const create = URL.createObjectURL,
      revoke = URL.revokeObjectURL;
    URL.createObjectURL = (obj) => {
      const url = create(obj);
      if (obj instanceof Blob && /application\/json|text\/csv|text\/plain/.test(obj.type))
        w.auditURLs.add(url);
      return url;
    };
    URL.revokeObjectURL = (url) => {
      w.auditURLs.delete(url);
      revoke(url);
    };
  }, learner);
  const csv = evidenceCsv
    .split("\n")
    .map((line, j) =>
      j === 0 ? line + ",note" : line + ",<img src=x onerror=alert(1)>" + source,
    )
    .join("\n");
  await loadAnalysis(page, csv, filename);
  await bindClaim(page);
  await page
    .getByLabel("Intended research claim", { exact: true })
    .fill("<script>window.auditExecuted=true</script>" + learner);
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
  await page
    .getByLabel("Project title", { exact: true })
    .fill('=HYPERLINK("' + learner + '")');
  await page.getByLabel("Research reflection", { exact: true }).fill(learner);
  const event = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download CSV report", exact: true }).click();
  const d = await event,
    text = await readFile((await d.path())!, "utf8");
  expect(text).toContain("'=HYPERLINK");
  expect(text).not.toContain("includedRows");
  expect(text).not.toContain("excludedRows");
  expect(text).not.toContain(filename);
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as unknown as { auditURLs: Set<string> }).auditURLs.size,
      ),
    )
    .toBe(0);
  expect(
    await page.evaluate(() => ({
      local: localStorage.length,
      session: sessionStorage.length,
      cookie: document.cookie,
      executed: (window as unknown as { auditExecuted?: boolean }).auditExecuted ?? false,
      learnerInWorker:
        (window as unknown as { auditLearnerInWorker?: boolean }).auditLearnerInWorker ??
        false,
    })),
  ).toEqual({
    local: 0,
    session: 0,
    cookie: "",
    executed: false,
    learnerInWorker: false,
  });
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([]);
  expect(leaks).toEqual([]);
  expect(external).toEqual([]);
  await page.getByRole("button", { name: "Clear session", exact: true }).click();
  await page.getByRole("button", { name: "Confirm clear session", exact: true }).click();
  await expect(page.getByLabel("Project title", { exact: true })).toHaveValue("");
  await page.reload();
  await expect(page.locator(".readiness-trace-grid .readiness-status")).toHaveText([
    "missing",
    "missing",
    "missing",
    "missing",
  ]);
});
