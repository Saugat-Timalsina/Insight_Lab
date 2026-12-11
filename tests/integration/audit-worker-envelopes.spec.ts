import { test, expect } from "@playwright/test";
import { parseCsv } from "@/lib/csv/parse";
import { profileTable } from "@/lib/profiling/profile";
import { prepareAnalysisInput } from "@/lib/analysis/input";
import { defaultAnalysis } from "@/content/statistical-methods";
import { initialConfig } from "@/content/experiments";
test("A8-07: malformed functional worker envelopes are safely rejected and subsequent valid work recovers", async ({
  page,
}) => {
  test.setTimeout(60000);
  const data = profileTable(parseCsv("x,y\n1.5,6\n2.5,4\n3.5,5"), {
      id: "audit-worker",
      name: "synthetic.csv",
      source: { kind: "local" },
      parseMs: 0,
    }),
    input = prepareAnalysisInput(data, defaultAnalysis(data.profile)),
    config = initialConfig("simpson");
  for (const kind of ["dataset", "experiments", "statistics"] as const) {
    let url: string;
    if (kind === "experiments") {
      const event = page.waitForEvent("worker");
      await page.goto("/bias-explorer");
      url = (await event).url();
    } else {
      await page.goto(kind === "statistics" ? "/statistics-lab" : "/dataset-doctor");
      const event = page.waitForEvent("worker");
      await page
        .getByRole("button", { name: "Load Community garden", exact: true })
        .click();
      const datasetUrl = (await event).url();
      if (kind === "dataset") url = datasetUrl;
      else {
        await expect(
          page.getByLabel("Statistical method", { exact: true }),
        ).toBeVisible();
        const event = page.waitForEvent("worker");
        await page.getByRole("button", { name: "Run analysis", exact: true }).click();
        url = (await event).url();
      }
    }
    const outcomes = await page.evaluate(
      async ({ url, kind, input, config }) => {
        const w = new Worker(url),
          responses: unknown[] = [];
        async function ask(payload: unknown, finalKind?: string) {
          return await new Promise<Record<string, unknown>>((resolve, reject) => {
            const timer = setTimeout(
              () => reject(new Error("Boundary probe timed out")),
              5000,
            );
            w.onerror = (e) => {
              e.preventDefault();
              clearTimeout(timer);
              reject(new Error("Uncaught worker exception"));
            };
            w.onmessage = (e) => {
              if (finalKind && e.data.kind !== finalKind) return;
              clearTimeout(timer);
              resolve(e.data);
            };
            w.postMessage(payload);
          });
        }
        try {
          for (const value of [
            null,
            [],
            "AUDIT_ENVELOPE_PRIVATE",
            {},
            { kind: "bogus", requestId: -1 },
          ])
            responses.push(await ask(value));
          const recovery =
            kind === "dataset"
              ? await ask(
                  {
                    kind: "load",
                    jobId: "audit-recovery",
                    file: new File(["value\n1.5\n2.5\n3.5"], "synthetic.csv"),
                    source: { kind: "local" },
                  },
                  "ready",
                )
              : kind === "statistics"
                ? await ask({ kind: "run", requestId: 9, input })
                : await ask({ requestId: 9, config });
          return { responses, recovery };
        } finally {
          w.terminate();
        }
      },
      { url, kind, input, config },
    );
    expect(outcomes.responses).toHaveLength(5);
    for (const r of outcomes.responses)
      expect(JSON.stringify(r)).toContain("Malformed local");
    expect(JSON.stringify(outcomes.responses)).not.toContain("AUDIT_ENVELOPE_PRIVATE");
    if (kind === "dataset") expect(outcomes.recovery.kind).toBe("ready");
    else if (kind === "statistics") expect(outcomes.recovery.kind).toBe("result");
    else expect(outcomes.recovery.result).toBeTruthy();
  }
});
