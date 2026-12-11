import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { existsSync } from "node:fs";
const root = process.cwd(),
  errors = [];
let checked = 0;
async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (
      [
        "node_modules",
        ".git",
        ".next",
        "work",
        "playwright-report",
        "test-results",
      ].includes(entry.name)
    )
      continue;
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(file);
    else if (file.endsWith(".md")) {
      const text = (await readFile(file, "utf8")).replace(/```[\s\S]*?```/g, "");
      for (const match of text.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g)) {
        let target = match[1].trim().replace(/^<|>$/g, "");
        if (/^(https?:|mailto:|#)/.test(target)) continue;
        target = target.split("#")[0];
        if (!target) continue;
        checked++;
        if (!existsSync(path.resolve(path.dirname(file), decodeURIComponent(target))))
          errors.push({ file: path.relative(root, file), target });
      }
    }
  }
}
await walk(root);
console.log(JSON.stringify({ checked, errors }, null, 2));
if (errors.length) process.exitCode = 1;
