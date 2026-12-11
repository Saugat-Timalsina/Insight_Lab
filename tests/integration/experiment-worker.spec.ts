import { test, expect } from "@playwright/test";
import { experiments, initialConfig } from "../../src/content/experiments";
import type { ExperimentResult } from "../../src/types/experiments";
test("production simulation worker runs all models, replays exactly and rejects malformed input", async ({
  page,
}) => {
  const started = page.waitForEvent("worker");
  await page.goto("/bias-explorer");
  const url = (await started).url();
  await expect(page.locator(".bias-run-status")).toHaveText("Results ready.");
  const configs = experiments.map((d) => initialConfig(d.id));
  const results = await page.evaluate(
    async ({ url, configs }) => {
      const w = new Worker(url),
        results: { requestId: number; result?: ExperimentResult; error?: string }[] = [];
      async function ask(config: unknown, requestId: number) {
        return await new Promise<{
          requestId: number;
          result?: ExperimentResult;
          error?: string;
        }>((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error("Worker timed out")), 10000);
          w.onmessage = (e) => {
            clearTimeout(timer);
            resolve(e.data);
          };
          w.postMessage({ requestId, config });
        });
      }
      try {
        for (const [i, c] of configs.entries()) {
          const first = await ask(c, i * 2 + 1),
            replay = await ask(c, i * 2 + 2);
          if (JSON.stringify(first.result) !== JSON.stringify(replay.result))
            throw new Error("Replay mismatch");
          results.push(first);
        }
        results.push(await ask({ ...configs[0], seed: 0 }, 99));
        return results;
      } finally {
        w.terminate();
      }
    },
    { url, configs },
  );
  expect(results).toHaveLength(9);
  for (const [i, r] of results.slice(0, 8).entries()) {
    expect(r.requestId).toBe(i * 2 + 1);
    expect(r.result!.config.id).toBe(configs[i]!.id);
    expect(r.error).toBeUndefined();
  }
  expect(results[8]!.error).toContain("could not run");
});
