import Link from "next/link";

const guidance = {
  dataset: [
    "Inspect the row counts and columns, then investigate missing values and repeats.",
    "measurements",
  ],
  visualization: [
    "Choose a chart and variables, then compare the view with its numerical table.",
    "shade",
  ],
  statistics: [
    "Choose a method, review the study design, then run and inspect the analysis.",
    "shade",
  ],
  evidence: [
    "Bind a result revision, describe your claim, then evaluate its support.",
    "before-sharing",
  ],
  bias: [
    "Choose a lesson, make a prediction, then change one condition.",
    "before-sharing",
  ],
  readiness: [
    "Link current evidence, review the gaps, and record your own decisions.",
    "before-sharing",
  ],
} as const;

export function WorkspaceGuide({
  module,
  resultsId,
}: {
  module: keyof typeof guidance;
  resultsId?: string | undefined;
}) {
  const [next, target] = guidance[module];
  return (
    <div className="workspace-wayfinding">
      <p>
        <strong>Next:</strong> {next}
      </p>
      {resultsId && <a href={`#${resultsId}`}>Results</a>}
      <Link href={`/verify#${target}`}>
        Verify your results <span aria-hidden="true">↗</span>
      </Link>
    </div>
  );
}
