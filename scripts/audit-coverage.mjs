import { build } from "vite";
import { mkdir, readFile, writeFile, readdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { createRequire } from "node:module";
const root = process.cwd(),
  folder = path.join(root, "work/audit/coverage-bundle"),
  raw = path.join(root, "work/audit/source-coverage", String(Date.now()));
await mkdir(raw, { recursive: true });
await build({
  configFile: false,
  resolve: { alias: { "@": path.join(root, "src") } },
  build: {
    ssr: "scripts/audit-coverage-entry.ts",
    outDir: folder,
    sourcemap: true,
    minify: false,
    emptyOutDir: true,
    rollupOptions: { output: { entryFileNames: "coverage-entry.mjs" } },
  },
  logLevel: "error",
});
execFileSync(process.execPath, [path.join(folder, "coverage-entry.mjs")], {
  cwd: root,
  env: { ...process.env, NODE_V8_COVERAGE: raw },
  stdio: "inherit",
});
const generated = await readFile(path.join(folder, "coverage-entry.mjs"), "utf8"),
  map = JSON.parse(await readFile(path.join(folder, "coverage-entry.mjs.map"), "utf8"));
const { SourceMapConsumer } = createRequire(import.meta.url)("source-map-js"),
  consumer = new SourceMapConsumer(map),
  starts = [0];
for (let j = 0; j < generated.length; j++) if (generated[j] === "\n") starts.push(j + 1);
function position(offset) {
  let lo = 0,
    hi = starts.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (starts[mid] <= offset) lo = mid;
    else hi = mid - 1;
  }
  return { line: lo + 1, column: offset - starts[lo] };
}
const functions = [];
for (const f of await readdir(raw)) {
  if (!f.endsWith(".json")) continue;
  const report = JSON.parse(await readFile(path.join(raw, f), "utf8"));
  for (const script of report.result) {
    if (!script.url.endsWith("/coverage-entry.mjs")) continue;
    for (const fn of script.functions) {
      const range = fn.ranges[0],
        original = consumer.originalPositionFor({
          ...position(range.startOffset),
          bias: SourceMapConsumer.LEAST_UPPER_BOUND,
        });
      if (!original.source?.includes("src/")) continue;
      functions.push({
        file: "src/" + original.source.split("src/").at(-1),
        line: original.line,
        name: fn.functionName || "anonymous",
        executed: range.count > 0,
        unexecutedRanges: fn.ranges.filter((r) => r.count === 0).length,
        totalRanges: fn.ranges.length,
      });
    }
  }
}
const result = {
  scope:
    "Standalone source-mapped deterministic audit harness, not the complete unit/browser suite or statement/branch coverage. Coverage demonstrates execution exposure only, not correctness or adequacy.",
  functions,
  observedFunctions: functions.length,
  executedFunctions: functions.filter((f) => f.executed).length,
  unexecuted: functions.filter((f) => !f.executed),
};
await writeFile(
  "work/audit/source-coverage-summary.json",
  JSON.stringify(result, null, 2) + "\n",
);
console.log(
  JSON.stringify({
    observed: result.observedFunctions,
    executed: result.executedFunctions,
    unexecuted: result.unexecuted.length,
  }),
);
