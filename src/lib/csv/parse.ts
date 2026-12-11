import Papa from "papaparse";
import { DATA_LIMITS, DatasetError, validateFile } from "./limits";
export type RawTable = {
  headers: string[];
  rows: string[][];
  skippedBlankRecords: number;
};
export function decodeUtf8(bytes: ArrayBuffer): string {
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (text.includes("\0"))
      throw new DatasetError("Binary or NUL content is not supported. Save a UTF-8 CSV.");
    return text;
  } catch (error) {
    if (error instanceof DatasetError) throw error;
    throw new DatasetError(
      "This file is not valid UTF-8. Save it as UTF-8 CSV and try again.",
    );
  }
}
export function parseCsv(
  text: string,
  progress: (fraction: number) => void = () => {},
): RawTable {
  if (new TextEncoder().encode(text).byteLength > DATA_LIMITS.bytes)
    throw new DatasetError("This file exceeds 5 MiB.");
  if (text.includes("\0"))
    throw new DatasetError("Binary or NUL content is not supported.");
  const table: RawTable = { headers: [], rows: [], skippedBlankRecords: 0 };
  let cursor = 0;
  Papa.parse<string[]>(text, {
    delimiter: ",",
    dynamicTyping: false,
    skipEmptyLines: false,
    step(result, parser) {
      const start = cursor;
      cursor = result.meta.cursor;
      if (result.errors.length) {
        parser.abort();
        throw new DatasetError(
          "Malformed CSV quoting. Check quotes and separators near record " +
            (table.rows.length + 2) +
            ". No partial dataset was accepted.",
        );
      }
      // Skip only physically blank records, not quoted empty fields or delimiter-only rows.
      if (text.slice(start, cursor).trim() === "") {
        if (cursor > start) table.skippedBlankRecords++;
        return;
      }
      const row = result.data;
      if (!table.headers.length) {
        if (row.length > DATA_LIMITS.columns)
          throw new DatasetError("The file exceeds 100 columns.");
        if (row.length === 1 && /[;\t]/.test(row[0] ?? ""))
          throw new DatasetError(
            "The header appears to use tabs or semicolons. Save a comma-separated CSV.",
          );
        const seen = new Set<string>();
        for (const name of row) {
          if (!name.trim())
            throw new DatasetError(
              "A column header is blank. Give every column a name in the source file.",
            );
          if (name.length > DATA_LIMITS.headerLength)
            throw new DatasetError(
              "A header exceeds 256 UTF-16 code units. Shorten it in the source file.",
            );
          const normalized = name.trim().toLowerCase();
          if (seen.has(normalized))
            throw new DatasetError(
              "Column headers repeat after ignoring case and surrounding spaces. Rename them in the source file.",
            );
          seen.add(normalized);
        }
        table.headers = row;
        return;
      }
      if (row.length !== table.headers.length)
        throw new DatasetError(
          "Record " +
            (table.rows.length + 2) +
            " has " +
            row.length +
            " fields; expected " +
            table.headers.length +
            ". Check commas and quoted fields.",
        );
      if (table.rows.length >= DATA_LIMITS.rows)
        throw new DatasetError(
          "The file exceeds 20,000 data rows. No rows were silently dropped.",
        );
      if (row.some((cell) => cell.length > DATA_LIMITS.cellLength))
        throw new DatasetError(
          "A cell exceeds 10,000 UTF-16 code units. Shorten it in the source file.",
        );
      table.rows.push(row);
      if (table.rows.length % 256 === 0)
        progress(Math.min(1, cursor / Math.max(1, text.length)));
    },
  });
  if (!table.headers.length)
    throw new DatasetError("No header was found. Choose a nonempty CSV.");
  if (!table.rows.length)
    throw new DatasetError("The file has a header but no data rows.");
  progress(1);
  return table;
}
export async function readCsv(
  file: File,
  progress: (fraction: number) => void,
): Promise<RawTable> {
  validateFile(file);
  return parseCsv(decodeUtf8(await file.arrayBuffer()), progress);
}
