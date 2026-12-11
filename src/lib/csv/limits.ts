export const DATA_LIMITS = Object.freeze({
  bytes: 5 * 1024 * 1024,
  rows: 20_000,
  columns: 100,
  cellLength: 10_000,
  headerLength: 256,
  previewRows: 20,
  frequencyPage: 10,
});
export class DatasetError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DatasetError";
  }
}
export function validateFile(file: Pick<File, "name" | "size">) {
  if (!/\.csv$/i.test(file.name))
    throw new DatasetError(
      "Choose a .csv file saved as UTF-8, with commas between columns.",
    );
  if (file.size === 0)
    throw new DatasetError(
      "This file is empty. Choose a CSV with a header and at least one data row.",
    );
  if (file.size > DATA_LIMITS.bytes)
    throw new DatasetError(
      "This file exceeds 5 MiB. Make a smaller source file; InsightLab will not truncate it.",
    );
}
