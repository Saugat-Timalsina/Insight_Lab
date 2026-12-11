/// <reference lib="webworker" />
import { runExperiment } from "@/lib/simulations/models";
import type { ExperimentConfig } from "@/types/experiments";
self.onmessage = (
  event: MessageEvent<{ requestId: number; config: ExperimentConfig }>,
) => {
  const payload = event.data;
  if (
    !payload ||
    typeof payload !== "object" ||
    Array.isArray(payload) ||
    !Number.isSafeInteger(payload.requestId) ||
    payload.requestId < 1
  ) {
    self.postMessage({ requestId: 0, error: "Malformed local experiment request." });
    return;
  }
  const { requestId, config } = payload;
  try {
    self.postMessage({ requestId, result: runExperiment(config) });
  } catch {
    self.postMessage({
      requestId,
      error:
        "This experiment could not run. Check the bounded controls, then replay or reset.",
    });
  }
};
