import assert from "node:assert/strict";
import ref from "../tests/fixtures/audit-statistics-reference.json";
import { summarize } from "@/lib/statistics/numeric";
import * as s from "@/lib/analysis/statistics";
import * as p from "@/lib/analysis/distributions";
import { experiments, initialConfig } from "@/content/experiments";
import { runExperiment } from "@/lib/simulations/models";
import { parseCsv } from "@/lib/csv/parse";
import { profileTable } from "@/lib/profiling/profile";
import { defaultSpec } from "@/lib/visualization/recommendations";
import { prepareChart, chartPage } from "@/lib/visualization/transform";
import { chartSvg } from "@/lib/visualization/svg";
import { visualizationExport } from "@/lib/visualization/export";
import { demonstration, demonstrationScenarios } from "@/lib/evidence/scenarios";
import { evaluateEvidence } from "@/lib/evidence/engine";
import { readinessDemonstration } from "@/lib/readiness/demonstration";
import {
  assessReadiness,
  presentationPrompts,
  reviewCriterion,
} from "@/lib/readiness/engine";
import { readinessExport } from "@/lib/readiness/report";
for (const raw of ref.methods) {
  const f = raw as unknown as {
    kind: string;
    x: number[];
    y: number[];
    groups: number[][];
    table: number[][];
  };
  if (f.kind === "summary") summarize(f.x);
  if (f.kind === "pearson") s.correlation(f.x, f.y, 0.95);
  if (f.kind === "spearman") s.spearman(f.x, f.y, 819271);
  if (f.kind === "regression") s.regression(f.x, f.y, 0.95);
  if (f.kind === "welch") s.welch(f.x, f.y, 0.95);
  if (f.kind === "paired") s.paired(f.x, f.y, 0.95);
  if (f.kind === "anova") s.anova(f.groups);
  if (f.kind === "chi") s.chiSquare(f.table);
}
for (const f of ref.probabilities) {
  const a = f.args;
  if (f.kind === "student") p.studentSurvival(a[0]!, a[1]!);
  if (f.kind === "critical") p.studentCritical(a[0]!, a[1]!);
  if (f.kind === "f") p.fSurvival(a[0]!, a[1]!, a[2]!);
  if (f.kind === "gamma") p.gammaSurvival(a[0]!, a[1]!);
}
for (const d of experiments) {
  const c = initialConfig(d.id);
  assert.equal(runExperiment(c).version, "1.0");
  for (const ctrl of d.controls)
    for (const v of ctrl.options ?? [ctrl.min!, ctrl.max!]) {
      const b = structuredClone(c);
      b.parameters[ctrl.key] = v;
      runExperiment(b);
    }
}
const data = profileTable(
  parseCsv(
    "day,group,x,y\n2026-01-01,A,1,5\n2026-01-02,A,2,3\n2026-01-03,B,4,2\n2026-01-04,B,5,1",
  ),
  {
    id: "coverage",
    name: "synthetic.csv",
    source: { kind: "synthetic", exampleId: "coverage" },
    parseMs: 0,
  },
);
for (const kind of ["scatter", "histogram", "bar", "box", "line", "heatmap"] as const) {
  const spec = defaultSpec(data.profile, kind);
  Object.assign(spec, {
    x: kind === "bar" ? "c1" : kind === "line" ? "c0" : "c2",
    y: "c3",
    columns: ["c2", "c3"],
    aggregation: kind === "bar" ? "mean" : "none",
  });
  const chart = prepareChart(data, spec);
  assert.equal(chart.model.unavailable, null);
  chartSvg(chartPage(chart, 0));
  visualizationExport(chart, "json");
  visualizationExport(chart, "csv");
}
for (const d of demonstrationScenarios)
  assert.equal(evaluateEvidence(demonstration(d.id)).findings.length, 30);
const i = readinessDemonstration();
assert.equal(assessReadiness(i).criteria.length, 24);
presentationPrompts(i);
for (const c of assessReadiness(i).criteria)
  i.state.reviews.push(
    reviewCriterion(i, c.definition.id, "investigate", "Audit harness review."),
  );
for (const f of ["json", "csv", "text", "manifest"] as const)
  assert.ok(readinessExport(i, f, "2026-12-10T19:00:00Z").text.length > 0);
console.log("Standalone source-mapped audit harness completed.");
