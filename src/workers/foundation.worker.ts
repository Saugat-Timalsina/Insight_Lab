import { parseReference } from "@/lib/csv/parse-reference";
import { summarizeReference } from "@/lib/statistics/summarize-reference";
import type { CheckRequest, CheckResponse } from "@/types/foundation-check";
self.onmessage = (event: MessageEvent<CheckRequest>) => {
  const { id, csv } = event.data;
  let response: CheckResponse;
  try {
    const rows = parseReference(csv);
    const points = rows.slice(1).map((row) => ({ x: Number(row[0]), y: Number(row[1]) }));
    response = {
      id,
      ok: true,
      summary: summarizeReference(points.map((p) => p.x)),
      points,
    };
  } catch {
    response = {
      id,
      ok: false,
      error: "The synthetic integration check could not complete.",
    };
  }
  self.postMessage(response);
};
