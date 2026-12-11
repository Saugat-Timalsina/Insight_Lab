import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const local = (name: string, text: string) => ({
  name,
  mimeType: "text/csv",
  buffer: Buffer.from(text),
});
async function upload(
  page: import("@playwright/test").Page,
  text: string,
  name = "local.csv",
) {
  await page
    .getByLabel("Local CSV file", { exact: true })
    .setInputFiles(local(name, text));
}
async function ready(page: import("@playwright/test").Page, n: string) {
  await expect(page.getByTestId("row-count")).toHaveText(n);
  await expect(page.getByTestId("processing-status")).toHaveText(
    "Dataset ready. Source values have not been changed.",
  );
}
test.beforeEach(async ({ page }) => {
  await page.goto("/dataset-doctor", { waitUntil: "networkidle" });
});
test("examples, column search, numeric detail, frequency and raw-row pagination", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Load Community garden" }).click();
  await ready(page, "24");
  await expect(page.getByTestId("column-count")).toHaveText("7");
  await expect(page.getByTestId("missing-count")).toHaveText("0 0%");
  await page.getByLabel("Find a column").fill("height");
  await page.getByRole("button", { name: /^height_cm/ }).click();
  await expect(
    page.getByRole("heading", { name: "Numeric summary", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("27.5", { exact: true })).toHaveCount(2);
  await page.locator(".raw-frequency-disclosure>summary").click();
  await page.getByRole("button", { name: "Next categories" }).click();
  await expect(page.getByText(/Categories 11–20 of 24/)).toBeVisible();
  await page.getByRole("button", { name: "Next rows", exact: true }).click();
  await expect(
    page.getByText("Original data rows 21–24 of 24", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("Find a column").fill("not-present");
  await expect(page.getByText("No columns match this search.")).toBeVisible();
});
test("drag/drop works and mixed formats require explicit numeric inspection", async ({
  page,
}) => {
  const transfer = await page.evaluateHandle(() => {
    const d = new DataTransfer();
    d.items.add(
      new File(
        [
          "identifier,measure,flag,date\n001,1,true,2026-01-01\n002,NA,false,2026-02-30\n003,3,TRUE,2026-01-03",
        ],
        "dropped.csv",
        { type: "text/csv" },
      ),
    );
    return d;
  });
  await page.locator(".upload-zone").dispatchEvent("drop", { dataTransfer: transfer });
  await ready(page, "3");
  await page.getByRole("button", { name: /^measure/ }).click();
  await expect(
    page.getByRole("heading", { name: "Numeric summary", exact: true }),
  ).toHaveCount(0);
  await page.getByLabel("Inspect compatible numeric entries only").check();
  await expect(
    page.getByText("Valid n = 2; missing = 0; incompatible/protected = 1.", {
      exact: false,
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: /^identifier/ }).click();
  await expect(
    page.getByRole("heading", { name: "Numeric summary", exact: true }),
  ).toHaveCount(0);
  await expect(page.locator(".preview-scroll")).toContainText("001");
});
test("malformed and over-limit replacements preserve accepted data", async ({ page }) => {
  await upload(page, "x,y\n1,2\n3,4");
  await ready(page, "2");
  for (const [name, bytes, match] of [
    ["broken.csv", Buffer.from('x,y\n1,"broken'), "Malformed"],
    ["ragged.csv", Buffer.from("x,y\n1,2,3"), "fields"],
    ["binary.csv", Buffer.from([0xc3, 0x28]), "UTF-8"],
    ["nul.csv", Buffer.from("x\na\0b"), "NUL"],
    ["oversize.csv", Buffer.alloc(5 * 1024 * 1024 + 1, 97), "5 MiB"],
    ["rows.csv", Buffer.from("x\n" + "1\n".repeat(20001)), "20,000"],
    [
      "columns.csv",
      Buffer.from(
        Array.from({ length: 101 }, (_, i) => "c" + i).join(",") +
          "\n" +
          Array(101).fill("1").join(","),
      ),
      "100 columns",
    ],
  ] as const) {
    await page
      .getByLabel("Local CSV file", { exact: true })
      .setInputFiles({ name, mimeType: "text/csv", buffer: bytes });
    await expect(page.locator(".dataset-error[role=alert]")).toContainText(match);
    await expect(page.getByTestId("row-count")).toHaveText("2");
  }
});
test("cancellation, restart, and failed races keep the accepted session coherent", async ({
  page,
}) => {
  let url = "";
  page.on("worker", (w) => {
    url = w.url();
  });
  await upload(page, "x\n1\n2");
  await ready(page, "2");
  expect(url).not.toBe("");
  await page.route(url, async (route) => {
    await new Promise((r) => setTimeout(r, 500));
    try {
      await route.continue();
    } catch {
      /* terminated */
    }
  });
  await upload(page, "x\n1\n2\n3", "pending.csv");
  await page.getByRole("button", { name: "Cancel processing" }).click();
  await expect(page.getByTestId("processing-status")).toContainText(
    "Processing canceled",
  );
  await expect(page.getByTestId("row-count")).toHaveText("2");
  await page.waitForTimeout(600);
  await expect(page.getByTestId("row-count")).toHaveText("2");
  await page.unroute(url);
  await page.getByRole("button", { name: "Restart last file" }).click();
  await ready(page, "3");
  // A newer file supersedes an in-flight file; stale responses cannot replace it.
  await page.route(url, async (route) => {
    await new Promise((r) => setTimeout(r, 350));
    try {
      await route.continue();
    } catch {
      /* terminated */
    }
  });
  await upload(page, "x\n4\n5\n6\n7", "older.csv");
  await upload(page, "x\n8", "newest.csv");
  await ready(page, "1");
  await expect(page.locator(".dataset-filename")).toHaveText("newest.csv");
  await page.unroute(url);
});
test("one session survives module navigation, clears explicitly, and resets on reload", async ({
  page,
}) => {
  let workers = 0;
  page.on("worker", () => workers++);
  await page.getByRole("button", { name: "Load Community garden" }).click();
  await ready(page, "24");
  expect(workers).toBe(1);
  await page
    .getByRole("link", { name: "Open Visualization Studio", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Visualization Studio" }),
  ).toBeVisible();
  await expect(
    page.getByRole("complementary", { name: "Active dataset session" }),
  ).toContainText("community-garden.csv");
  await page.getByRole("link", { name: "Inspect dataset" }).click();
  await ready(page, "24");
  expect(workers).toBe(1);
  await page.getByRole("button", { name: "Reset session" }).click();
  await expect(page.getByTestId("row-count")).toHaveCount(0);
  await expect(
    page.getByRole("complementary", { name: "Active dataset session" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Load Community garden" }).click();
  await ready(page, "24");
  await page.reload();
  await expect(page.getByTestId("row-count")).toHaveCount(0);
});
test("privacy canaries stay out of requests, storage, console, and executable markup", async ({
  page,
}) => {
  const token = "PRIVATE_CANARY_582904";
  const requests: string[] = [],
    logs: string[] = [],
    sockets: string[] = [];
  page.on("request", (r) =>
    requests.push(
      JSON.stringify({ url: r.url(), headers: r.headers(), body: r.postData() }),
    ),
  );
  page.on("console", (m) => logs.push(m.text()));
  page.on("websocket", (s) => sockets.push(s.url()));
  const payload =
    "<img src=https://invalid.example/" + token + " onerror=window.datasetInjected=true>";
  await upload(
    page,
    "__proto__," + token + ",description\n001,1," + payload + "\n002,2,=1+1",
    token + ".csv",
  );
  await ready(page, "2");
  await expect(page.locator(".preview-scroll")).toContainText(payload);
  expect(await page.locator(".preview-scroll img").count()).toBe(0);
  await page.getByRole("button", { name: /^__proto__/ }).click();
  await page
    .getByRole("link", { name: "Open Visualization Studio", exact: true })
    .click();
  await page.getByRole("link", { name: "Inspect dataset" }).click();
  await page.getByRole("button", { name: "Reset session" }).click();
  await page.waitForTimeout(250);
  expect(requests.join("\n")).not.toContain(token);
  expect(logs.join("\n")).not.toContain(token);
  expect(sockets).toEqual([]);
  expect(requests.every((text) => !text.includes("invalid.example"))).toBe(true);
  expect(
    await page.evaluate(async () => ({
      local: localStorage.length,
      session: sessionStorage.length,
      cookies: document.cookie,
      indexed: (await indexedDB.databases()).length,
      injected:
        (window as Window & { datasetInjected?: boolean }).datasetInjected ?? false,
    })),
  ).toEqual({ local: 0, session: 0, cookies: "", indexed: 0, injected: false });
});
test("loaded profiles remain accessible and responsive", async ({ page }) => {
  test.setTimeout(90000);
  await page.getByRole("button", { name: "Load After-school workshop" }).click();
  await ready(page, "16");
  await page.getByRole("button", { name: /^rating/ }).click();
  await page.getByLabel("Inspect compatible numeric entries only").check();
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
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
test("outlier and representation prompts explain evidence and limits", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Load Neighborhood travel" }).click();
  await ready(page, "40");
  await page.getByRole("button", { name: /^travel_minutes/ }).click();
  await expect(page.locator(".outlier-note")).toContainText("1 outside fences");
  await page.getByText("Unusual numeric observations", { exact: true }).click();
  await expect(
    page.getByText("The Type 7 quartiles and IQR rule are descriptive flags", {
      exact: false,
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: /^area/ }).click();
  await page.getByText("One category dominates", { exact: true }).click();
  await expect(
    page.getByText("36 of 40 nonmissing entries", { exact: false }),
  ).toBeVisible();
});
test("keyboard users can reach file selection from the skip link", async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
  await expect(page.getByText("Skip to content", { exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
  await expect(page.getByLabel("Local CSV file", { exact: true })).toBeFocused();
});
