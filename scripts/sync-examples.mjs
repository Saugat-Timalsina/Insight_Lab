import { readFile, writeFile } from "node:fs/promises";
import Papa from "papaparse";
const catalog = [
  ["garden", "community-garden"],
  ["messy", "workshop-messy"],
  ["representation", "travel-representation"],
];
const bundled = {};
for (const [id, name] of catalog) {
  const text = await readFile(
    new URL("../public/datasets/" + name + ".csv", import.meta.url),
    "utf8",
  );
  const manifest = JSON.parse(
    await readFile(
      new URL("../public/datasets/" + name + ".provenance.json", import.meta.url),
      "utf8",
    ),
  );
  const parsed = Papa.parse(text, { skipEmptyLines: true });
  if (
    parsed.errors.length ||
    parsed.data.length - 1 !== manifest.rowCount ||
    JSON.stringify(parsed.data[0]) !== JSON.stringify(manifest.columns.map((c) => c.name))
  )
    throw new Error("Update reviewed provenance for " + name + " before syncing.");
  bundled[id] = text;
}
await writeFile(
  new URL("../src/content/example-data.json", import.meta.url),
  JSON.stringify(bundled, null, 2) + "\n",
);
console.log("Synchronized three reviewed synthetic examples.");
