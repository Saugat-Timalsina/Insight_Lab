import { expect } from "@playwright/test";
export const statisticalMethodIds = [
  "descriptive",
  "pearson",
  "spearman",
  "regression",
  "welch",
  "paired",
  "anova",
  "chi-square",
];
export function statisticalFixture(rows = 48, columns = 6, exact = false) {
  const headers = [
    "unit",
    "group",
    "before",
    "after",
    "category",
    "response",
    ...(columns > 6 ? ["note"] : []),
    ...Array.from({ length: Math.max(0, columns - 7) }, (_, i) => "v" + i),
  ];
  const records = Array.from({ length: rows }, (_, i) => [
    "u" + (i + 1),
    String.fromCharCode(65 + (i % 8)),
    String((i % 7) + 1),
    String(2 * ((i % 7) + 1) + (i % 3) - 1),
    i % 2 ? "Left" : "Right",
    Math.floor(i / 2) % 2 ? "Yes" : "No",
    ...(columns > 6 ? ["pad"] : []),
    ...Array.from({ length: Math.max(0, columns - 7) }, (_, j) => String((i + j) % 10)),
  ]);
  let csv = headers.join(",") + "\n" + records.map((r) => r.join(",")).join("\n");
  if (exact) {
    let extra = 5242880 - Buffer.byteLength(csv);
    if (extra < 0) throw new Error("Fixture exceeds file cap");
    for (let i = 0; extra > 0; i++) {
      const count = Math.min(extra, 9000);
      records[i][6] += "x".repeat(count);
      extra -= count;
    }
    csv = headers.join(",") + "\n" + records.map((r) => r.join(",")).join("\n");
    if (Buffer.byteLength(csv) !== 5242880) throw new Error("Incorrect byte fixture");
  }
  return csv;
}
export async function configureStatistics(page, method) {
  await page.getByLabel("Statistical method", { exact: true }).selectOption(method);
  await page
    .getByLabel(method === "chi-square" ? "Row category" : "X measurement", {
      exact: true,
    })
    .selectOption(method === "chi-square" ? "c4" : "c2");
  if (["pearson", "spearman", "regression", "paired", "chi-square"].includes(method))
    await page
      .getByLabel(method === "chi-square" ? "Column category" : "Y measurement", {
        exact: true,
      })
      .selectOption(method === "chi-square" ? "c5" : "c3");
  if (["welch", "anova"].includes(method)) {
    await page.getByLabel("Group variable", { exact: true }).selectOption("c1");
    const labels =
      method === "welch" ? ["A", "B"] : ["A", "B", "C", "D", "E", "F", "G", "H"];
    for (const c of await page.locator(".stats-group-options input").all()) {
      const label = await c.locator("..").innerText();
      const desired = labels.some((v) => label.includes(JSON.stringify(v)));
      if (desired) await c.check();
      else if (await c.isChecked()) await c.uncheck();
    }
  }
  if (method === "paired")
    await page
      .getByLabel("Unique unit ID for pairing", { exact: true })
      .selectOption("c0");
  await page.getByLabel("Study design", { exact: true }).selectOption("observational");
  await page
    .getByLabel("Independence between units", { exact: true })
    .selectOption("independent");
  await page.getByLabel("Sampling approach", { exact: true }).selectOption("probability");
  if (["welch", "anova", "paired"].includes(method))
    await page
      .getByLabel("Comparison structure", { exact: true })
      .selectOption(method === "paired" ? "paired" : "independent");
  for (const c of await page.locator(".stats-confirmations input").all()) await c.check();
}
export async function runStatistics(page) {
  await page.getByRole("button", { name: "Run analysis", exact: true }).click();
  await expect(page.getByTestId("analysis-status")).toHaveText("Analysis ready.");
  await expect(page.locator(".stats-current")).toBeVisible();
  await expect(page.locator(".stats-unavailable")).toHaveCount(0);
}
