import Papa from "papaparse";
// Integration spike only, NOT a Dataset Doctor parser or upload validator.
export function parseReference(csv: string): string[][] {
  const parsed = Papa.parse<string[]>(csv, {
    delimiter: ",",
    dynamicTyping: false,
    skipEmptyLines: true,
  });
  if (parsed.errors.length) throw new Error("The reference CSV is malformed.");
  if (parsed.data.length < 2)
    throw new Error("The reference CSV needs a header and data.");
  const width = parsed.data[0]?.length;
  if (!width || parsed.data.some((row) => row.length !== width))
    throw new Error("The reference CSV has inconsistent columns.");
  return parsed.data;
}
