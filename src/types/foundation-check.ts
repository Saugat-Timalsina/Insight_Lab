export type ReferenceSummary = { n: number; mean: number; sampleVariance: number };
export type CheckRequest = { id: number; csv: string };
export type CheckResponse = { id: number } & (
  | { ok: true; summary: ReferenceSummary; points: { x: number; y: number }[] }
  | { ok: false; error: string }
);
