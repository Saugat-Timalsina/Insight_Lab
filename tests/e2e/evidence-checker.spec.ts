import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import { loadAnalysis, bindClaim, evaluate, evidenceCsv } from "../helpers/evidence";
const demoExpectations = [
  ["association", "EC-07", "consistent"],
  ["causal", "EC-17", "concern"],
  ["no-effect", "EC-12", "inconsistent"],
  ["population", "EC-20", "concern"],
  ["small-effect", "EC-13", "concern"],
  ["anova-pair", "EC-08", "inconsistent"],
  ["stale", "EC-02", "inconsistent"],
] as const;
test("seven computed demonstrations expose scoped findings and never become research evidence", async ({
  page,
}) => {
  await page.goto("/evidence-checker");
  for (const [id, rule, status] of demoExpectations) {
    await page.getByLabel("Evidence workspace", { exact: true }).selectOption(id);
    await expect(
      page.getByText("Synthetic demonstration — separate from your research", {
        exact: true,
      }),
    ).toBeVisible();
    await evaluate(page);
    if (id === "association")
      await page.getByLabel("Filter rule findings", { exact: true }).selectOption("all");
    await expect(page.locator(`[data-rule="${rule}"]`)).toHaveAttribute(
      "data-status",
      status,
    );
  }
  await page.getByLabel("Evidence workspace", { exact: true }).selectOption("research");
  await expect(
    page.getByRole("heading", { name: "No module output has been recorded yet." }),
  ).toBeVisible();
  await expect(page.getByLabel("Research question", { exact: true })).toHaveValue("");
});
test("one accepted import supplies actual analysis, chart, profile and explicit claim traceability", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (
      message: unknown,
      options: Transferable[] | StructuredSerializeOptions = [],
    ) {
      if ((message as { kind?: string }).kind === "load")
        (window as unknown as { imports: number }).imports =
          ((window as unknown as { imports?: number }).imports ?? 0) + 1;
      return Reflect.apply(original, this, [message, options]);
    };
  });
  await loadAnalysis(page);
  await bindClaim(page);
  await evaluate(page);
  await page.getByLabel("Filter rule findings", { exact: true }).selectOption("all");
  await expect(page.locator('[data-rule="EC-07"]')).toHaveAttribute(
    "data-status",
    "consistent",
  );
  await page
    .getByRole("link", { name: "Open Visualization Studio", exact: true })
    .click();
  await expect(page.getByTestId("chart-status")).toContainText("Chart ready.");
  await page.getByRole("link", { name: "Trace chart evidence", exact: true }).click();
  await expect(page.getByLabel("Research question", { exact: true })).toHaveValue(
    /How do X/,
  );
  const chart = page.getByLabel("Optional chart evidence revision", { exact: true });
  await chart.selectOption((await chart.locator("option").last().getAttribute("value"))!);
  await evaluate(page);
  await page.getByText("Evidence-to-claim traceability", { exact: true }).click();
  await expect(
    page.getByRole("region", { name: "Evidence to claim traceability", exact: true }),
  ).toContainText("student:design");
  await expect(page.getByTestId("evidence-snapshot").last()).toContainText("48 / 48");
  expect(
    await page.evaluate(() => (window as unknown as { imports: number }).imports),
  ).toBe(1);
});
test("setting changes mark the selected analysis stale and newer outputs require explicit rebinding", async ({
  page,
}) => {
  await loadAnalysis(page);
  await bindClaim(page);
  const select = page.getByLabel("Analysis evidence revision", { exact: true }),
    old = await select.inputValue();
  await evaluate(page);
  await page.getByLabel("Claimed direction", { exact: true }).selectOption("negative");
  await expect(page.getByTestId("evaluation-currency")).toContainText("stale");
  await expect(
    page.getByRole("button", { name: "Download evidence JSON", exact: true }),
  ).toBeDisabled();
  await page.getByRole("link", { name: "Open Statistics Lab", exact: true }).click();
  await page.getByLabel("Confidence level", { exact: true }).selectOption("0.99");
  await page
    .getByRole("link", {
      name: "Review this applied result in Evidence Checker",
      exact: true,
    })
    .click();
  await expect(
    page.getByLabel("Analysis evidence revision", { exact: true }),
  ).toHaveValue(old);
  await evaluate(page);
  await expect(page.locator('[data-rule="EC-02"]')).toHaveAttribute(
    "data-status",
    "inconsistent",
  );
  await expect(page.locator(".evidence-results .evidence-summary")).toContainText(
    "stale evidence",
  );
  await page.getByRole("link", { name: "Open Statistics Lab", exact: true }).click();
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
    page.getByLabel("Analysis evidence revision", { exact: true }),
  ).toHaveValue(old);
  const newer = await page
    .getByLabel("Analysis evidence revision", { exact: true })
    .locator("option")
    .last()
    .getAttribute("value");
  expect(newer).not.toBe(old);
  await page
    .getByLabel("Analysis evidence revision", { exact: true })
    .selectOption(newer!);
  await evaluate(page);
  await expect(page.locator('[data-rule="EC-07"]')).toHaveAttribute(
    "data-status",
    "inconsistent",
  );
});
test("accepted replacement preserves an explicit stale binding; clear and reload discard private research", async ({
  page,
}) => {
  await loadAnalysis(page);
  await bindClaim(page);
  await evaluate(page);
  await page
    .getByText("Dataset source, representation and coverage", { exact: true })
    .click();
  await page
    .getByLabel("Dataset provenance and collection procedure", { exact: true })
    .fill("Original source assertion");
  await page.getByText("Research-design and causal reasoning", { exact: true }).click();
  await page
    .getByLabel("Study design assertion", { exact: true })
    .selectOption("observational");
  await page.locator(".stats-ingestion > summary").click();
  await page.getByLabel("Local CSV file", { exact: true }).setInputFiles({
    name: "replacement.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(evidenceCsv),
  });
  await expect(
    page.getByText("Dataset ready. Source values have not been changed.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByLabel("Research question", { exact: true })).toHaveValue(
    /How do X/,
  );
  await evaluate(page);
  await expect(page.locator('[data-rule="EC-02"]')).toHaveAttribute(
    "data-status",
    "inconsistent",
  );
  await expect(page.locator(".evidence-results .evidence-summary")).toContainText(
    "stale evidence",
  );
  await expect(
    page.getByLabel("Dataset provenance and collection procedure", { exact: true }),
  ).toHaveValue("");
  await expect(page.getByLabel("Study design assertion", { exact: true })).toHaveValue(
    "unknown",
  );
  await page.getByRole("button", { name: "Clear session", exact: true }).click();
  await page.getByRole("button", { name: "Confirm clear session", exact: true }).click();
  await expect(page.getByLabel("Research question", { exact: true })).toHaveValue("");
  await expect(page.getByTestId("evidence-results")).toHaveCount(0);
  await page.getByLabel("Research question", { exact: true }).fill("Session-only draft");
  await page.reload();
  await expect(page.getByLabel("Research question", { exact: true })).toHaveValue("");
});
for (const format of ["JSON", "CSV", "TEXT"] as const)
  test(`local ${format} report preserves provenance and escapes spreadsheet text`, async ({
    page,
  }) => {
    await loadAnalysis(page);
    await bindClaim(page);
    await page
      .getByLabel("Intended research claim", { exact: true })
      .fill('=HYPERLINK("INERT_EXPORT")');
    await page.getByLabel(/^I confirm that the structured category/).check();
    await evaluate(page);
    await page
      .getByLabel("What information will you investigate next?", { exact: true })
      .fill("@SUM(1,2)");
    const pending = page.waitForEvent("download");
    await page
      .getByRole("button", { name: "Download evidence " + format, exact: true })
      .click();
    const d = await pending,
      text = await readFile((await d.path())!, "utf8");
    expect(d.suggestedFilename()).toMatch(/^insightlab-evidence\.(json|csv|txt)$/);
    expect(text).not.toContain("original-evidence-fixture.csv");
    if (format === "JSON") {
      const r = JSON.parse(text);
      expect(r.schemaVersion).toBe("1.0");
      expect(r.findings).toHaveLength(30);
      expect(r.rules).toHaveLength(30);
      expect(r.input.evidence[0].analysis.includedRows).toHaveLength(48);
      expect(r.input.evidence[0].analysis.excludedRows).toEqual([]);
      expect(r.input.evidence[0].analysis).not.toHaveProperty("graphics");
      expect(r.reflection.responses.investigate).toBe("@SUM(1,2)");
    }
    if (format === "CSV") {
      expect(text).toContain("'=HYPERLINK");
      expect(text).toContain("'@SUM");
    }
    if (format === "TEXT") expect(text).toContain("educational record");
  });
test("claim, source and reflection canaries stay inert, private and absent from workers", async ({
  page,
}) => {
  const canary = "EVIDENCE_PRIVATE_72931",
    claimCanary = "CLAIM_ONLY_91325";
  const leaks: string[] = [],
    external: string[] = [];
  await page.addInitScript(
    ({ claimCanary }) => {
      const original = Worker.prototype.postMessage;
      Worker.prototype.postMessage = function (
        message: unknown,
        options: Transferable[] | StructuredSerializeOptions = [],
      ) {
        if (JSON.stringify(message).includes(claimCanary))
          (window as unknown as { claimInWorker: boolean }).claimInWorker = true;
        return Reflect.apply(original, this, [message, options]);
      };
    },
    { claimCanary },
  );
  page.on("request", (r) => {
    const text = r.url() + JSON.stringify(r.headers()) + r.postData();
    if (text.includes(canary) || text.includes(claimCanary)) leaks.push(text);
    if (
      !r.url().startsWith("http://127.0.0.1:3100") &&
      !r.url().startsWith("blob:http://127.0.0.1:3100/") &&
      !r.url().startsWith("data:")
    )
      external.push(r.url());
  });
  page.on("console", (m) => {
    if (m.text().includes(canary) || m.text().includes(claimCanary)) leaks.push(m.text());
  });
  page.on("websocket", (w) => leaks.push("Unexpected websocket " + w.url()));
  await loadAnalysis(page, evidenceCsv.replace("x,y", `x_${canary},y`), canary + ".csv");
  await bindClaim(page);
  await page
    .getByLabel("Intended research claim", { exact: true })
    .fill(`<img src=x onerror="window.evidenceExecuted=true">${claimCanary}`);
  await page.getByLabel(/^I confirm that the structured category/).check();
  await page
    .getByText("Dataset source, representation and coverage", { exact: true })
    .click();
  await page
    .getByLabel("Dataset provenance and collection procedure", { exact: true })
    .fill("<script>" + claimCanary + "</script>");
  await evaluate(page);
  await page
    .getByLabel("Which alternative explanation could change your interpretation?", {
      exact: true,
    })
    .fill(claimCanary);
  expect(
    await page.evaluate(() => ({
      executed:
        (window as unknown as { evidenceExecuted?: boolean }).evidenceExecuted ?? false,
      worker: (window as unknown as { claimInWorker?: boolean }).claimInWorker ?? false,
      local: localStorage.length,
      session: sessionStorage.length,
      cookies: document.cookie,
    })),
  ).toEqual({ executed: false, worker: false, local: 0, session: 0, cookies: "" });
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([]);
  expect(leaks).toEqual([]);
  expect(external).toEqual([]);
});
test("native keyboard selection, meaning confirmation and evaluation work", async ({
  page,
}) => {
  await page.goto("/evidence-checker");
  const mode = page.getByLabel("Evidence workspace", { exact: true });
  await mode.focus();
  await mode.selectOption("causal");
  await page
    .getByRole("button", { name: "Evaluate structured claim", exact: true })
    .focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("evidence-status")).toContainText("Evaluation ready.");
  await expect(page.locator('[data-rule="EC-17"]')).toHaveAttribute(
    "data-status",
    "concern",
  );
  await page.locator('[data-rule="EC-17"] summary').focus();
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-rule="EC-17"] details')).toHaveAttribute("open");
});
test("loading cancellation, unknown designs and export failures leave the session intact", async ({
  page,
}) => {
  await loadAnalysis(page);
  await bindClaim(page);
  await page.evaluate(() => {
    const native = window.setTimeout;
    window.setTimeout = ((handler: TimerHandler, delay?: number, ...args: unknown[]) =>
      native(handler, delay === 0 ? 1000 : delay, ...args)) as typeof setTimeout;
  });
  await page
    .getByRole("button", { name: "Evaluate structured claim", exact: true })
    .click();
  await page.getByRole("button", { name: "Cancel evaluation", exact: true }).click();
  await expect(page.getByTestId("evidence-status")).toContainText("canceled");
  await expect(page.getByLabel("Research question", { exact: true })).toHaveValue(
    /How do X/,
  );
  await page.getByText("Research-design and causal reasoning", { exact: true }).click();
  await page.getByLabel("Study design assertion", { exact: true }).selectOption("other");
  await evaluate(page);
  await page.getByLabel("Filter rule findings", { exact: true }).selectOption("concern");
  await expect(page.locator('[data-rule="EC-16"]')).toBeVisible();
  await page.evaluate(() => {
    URL.createObjectURL = () => {
      throw new Error("Synthetic export failure");
    };
  });
  await page.getByRole("button", { name: "Download evidence JSON", exact: true }).click();
  await expect(page.getByTestId("evidence-status")).toContainText(
    "could not be prepared safely",
  );
});
for (const width of [1440, 390, 320])
  test(`all demonstration workflows pass full axe and reflow at ${width}px`, async ({
    page,
  }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/evidence-checker");
    for (const [id] of demoExpectations) {
      await page.getByLabel("Evidence workspace", { exact: true }).selectOption(id);
      await evaluate(page);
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
    await page.getByLabel("Evidence workspace", { exact: true }).selectOption("research");
    await page.getByText("Research-design and causal reasoning", { exact: true }).click();
    await page
      .getByText("Dataset source, representation and coverage", { exact: true })
      .click();
    await page
      .getByText("Statistical meanings, group scope and prediction", { exact: true })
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
  });
