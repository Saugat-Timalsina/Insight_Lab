import type { ReadinessInput } from "@/types/readiness";
import type { EvidenceRecord } from "@/types/evidence";
import type { ChartDownload, ViewCell } from "@/types/visualization";
import { csvCell } from "@/lib/visualization/export";
import { assessReadiness, presentationPrompts, presentationScope } from "./engine";
import { dimensions } from "./catalog";
export function outputSummary(r: EvidenceRecord) {
  const a = r.analysis;
  return {
    id: r.id,
    revision: r.revision,
    kind: r.kind,
    datasetId: r.datasetId,
    status: r.status,
    reason: r.reason,
    analysis: a
      ? {
          schemaVersion: a.schemaVersion,
          engineVersion: a.engineVersion,
          method: a.method,
          config: a.config,
          provenance: a.provenance,
          counts: a.counts,
          excludedCount: a.counts.total - a.counts.included,
          measures: a.measures,
          intervals: a.intervals,
          assumptions: a.assumptions,
          warnings: a.warnings,
          limitations: a.limitations,
          inference: a.inference,
          unavailable: a.unavailable,
          reproducibility: a.reproducibility,
        }
      : null,
    chart: r.chart,
  };
}
export const reportDisclosure =
  "Educational self-assessment, not a grade, peer review, institutional approval or scientific certification. Computed summaries are distinguished from student assertions. No raw dataset, individual row indices, plot marks, tables of individual observations or uploaded filename are included. Private free text, headers, selected categories and aggregate results may still be sensitive: review before sharing. A manifest cannot reproduce computation without the original authorized dataset.";
export function readinessReport(i: ReadinessInput, generatedAt: string) {
  if (!Number.isFinite(Date.parse(generatedAt)))
    throw new Error("A valid generation timestamp is required.");
  const assessment = assessReadiness(i),
    b = i.state.binding;
  const outputs = i.evidence.evidence
    .filter((r) => r.id === b?.analysisId || r.id === b?.chartId)
    .map(outputSummary);
  const ev = i.evaluations.find((v) => v.id === b?.evaluationId);
  const evalTrace = assessment.trace.find((t) => t.kind === "evaluation")!;
  const evaluation = ev
    ? {
        id: ev.id,
        status: evalTrace.status,
        reason: evalTrace.reason,
        schemaVersion: ev.result.schemaVersion,
        engineVersion: ev.result.engineVersion,
        claim: ev.result.input.claim,
        study: ev.result.input.study,
        source: ev.result.input.source,
        datasetId: ev.result.input.dataset?.id ?? null,
        evidenceRefs: ev.result.input.evidence.map((r) => ({
          id: r.id,
          revision: r.revision,
          datasetId: r.datasetId,
          status: r.status,
        })),
        findings: ev.result.findings,
        unresolved: ev.result.unresolved,
        limitations: ev.result.limitations,
        reproducibility: ev.result.reproducibility,
      }
    : null;
  const manifest = {
    version: "1.0",
    application: { name: "InsightLab", version: "0.1.0", functionalPhase: 7 },
    checklistVersion: assessment.checklistVersion,
    evidenceEngineVersion: ev?.result.engineVersion ?? null,
    dataset: i.evidence.dataset,
    studentProvidedProvenance: {
      origin: "student-assertion",
      independentlyVerified: false,
      value: i.evidence.source,
    },
    binding: b,
    trace: assessment.trace,
    configurations: outputs.map((r) => ({
      id: r.id,
      revision: r.revision,
      status: assessment.trace.find((t) => t.id === r.id)?.status ?? "unavailable",
      analysis: r.analysis
        ? {
            method: r.analysis.method,
            config: r.analysis.config,
            provenance: r.analysis.provenance,
            counts: r.analysis.counts,
            excludedCount: r.analysis.excludedCount,
            reproducibility: r.analysis.reproducibility,
          }
        : null,
      chart: r.chart
        ? {
            spec: r.chart.spec,
            variables: r.chart.variables,
            counts: r.chart.counts,
            methodVersion: r.chart.methodVersion,
          }
        : null,
    })),
    evidenceRuleVersions: ev?.result.reproducibility.ruleVersions ?? [],
    readinessCriteria: assessment.criteria.map((c) => ({
      id: c.definition.id,
      version: c.definition.version,
    })),
    missingValueHandling:
      "Source values unchanged. Analysis uses the linked method’s documented complete-case/filter policy; missing, invalid and filtered counts are separate. Chart eligible/displayed/aggregated counts differ by chart. Inspect configurations and source modules. No automatic imputation, deduplication or outlier removal.",
    biasExperiments: {
      role: "Educational concept links only; no synthetic experiment is empirical support for this claim.",
      seedsIncluded: false,
      reason:
        "No Bias Explorer simulation output is bound as research evidence. Reproduce those separately using their own model/seed exports.",
    },
    requiredToRepeat: [
      "Original authorized CSV, same values and order, including original missing-value representations; it is intentionally not embedded.",
      "Compatible application source and dependency lockfile, method/checklist/evidence versions, variables, filters, confidence level, seed and design assertions.",
      "Collection documentation and any external decisions not recoverable from a session report. Dataset IDs are session-local, not content hashes or authenticity certificates.",
    ],
    limitations: [
      ...reportLimits,
      ...(i.evidence.dataset?.source.kind === "synthetic"
        ? ["Dataset is synthetic; it cannot establish empirical claims."]
        : []),
    ],
  };
  return {
    schemaVersion: "1.0",
    reportVersion: "1.0",
    generatedAt,
    mode: i.mode,
    disclosure: reportDisclosure,
    project: {
      origin: "student-assertion",
      independentlyVerified: false,
      context: b,
      information: i.state.project,
      question: i.evidence.claim.question,
      population: i.evidence.claim.population,
      study: i.evidence.study,
      source: i.evidence.source,
      claim: i.evidence.claim,
    },
    computed: { dataset: i.evidence.dataset, outputs, evaluation },
    assessment: {
      ...assessment,
      criteria: assessment.criteria.map(({ scope, review, ...c }) => {
        void scope;
        return {
          ...c,
          review: review
            ? {
                criterionId: review.criterionId,
                version: review.version,
                decision: review.decision,
                note: review.note,
                origin: "student-review",
                current: !c.staleReview,
              }
            : null,
        };
      }),
    },
    reflections: {
      origin: "student-authored",
      project: i.state.project.reflection,
      evidenceChecker: i.evidenceReflection,
      journal: i.state.journal.map((j) => ({
        ...j,
        currentContext:
          j.context?.datasetId === b?.datasetId &&
          j.context?.question === b?.question &&
          assessment.contextCurrent,
        currentEvidenceReferences: j.refs.every((ref) =>
          assessment.trace.some((t) => t.id === ref && t.status === "current"),
        ),
      })),
    },
    presentation: {
      prompts: presentationPrompts(i),
      responses: i.state.responses.map(({ scope, ...r }) => ({
        ...r,
        current: scope === presentationScope(i),
        origin: "student-authored",
      })),
    },
    alignment: {
      status:
        "Independent original educational checklist. No official affiliation or current DataJam rubric compliance claim.",
      review:
        "Existing public-source analysis reviewed 2026-12-10; original access 2026-12-08. High-school 2026 and community-college 2025–26 editions conflict with live 2026–27 labels and date listings. Current governing rubric unverified.",
      source: "docs/RESEARCH_AND_COMPETITOR_ANALYSIS.md (D2–D7)",
    },
    manifest,
  };
}
const reportLimits = [
  "No educator or learning-effectiveness validation has been conducted. Free text is not semantically evaluated.",
  "Student review cannot resolve a computed methodological finding. Missing information is distinct from an inconsistency.",
  "Session output registries are bounded (eight module outputs, four evaluations); evicted references remain explicitly unavailable.",
  "A saved manifest does not guarantee computational reproducibility, replicability or generalizability. No original data or original filename are exported.",
];
export function readinessExport(
  i: ReadinessInput,
  format: "json" | "csv" | "text" | "manifest",
  generatedAt: string,
): ChartDownload {
  const report = readinessReport(i, generatedAt),
    prefix =
      i.mode === "demonstration"
        ? "insightlab-synthetic-readiness"
        : "insightlab-readiness";
  if (format === "manifest")
    return {
      filename: prefix + "-manifest.json",
      mime: "application/json",
      text:
        JSON.stringify({ ...report.manifest, generatedAt, mode: i.mode }, null, 2) + "\n",
    };
  if (format === "json")
    return {
      filename: prefix + ".json",
      mime: "application/json",
      text: JSON.stringify(report, null, 2) + "\n",
    };
  if (format === "text")
    return {
      filename: prefix + ".txt",
      mime: "text/plain;charset=utf-8",
      text:
        `InsightLab research-readiness review\nGenerated: ${generatedAt}\n${reportDisclosure}\n\n` +
        Object.entries(report)
          .map(
            ([k, v]) =>
              `${k.toUpperCase()}\n${typeof v === "string" ? v : JSON.stringify(v, null, 2)}`,
          )
          .join("\n\n") +
        "\n",
    };
  if (format !== "csv") throw new Error("Unsupported export format.");
  // Comprehensive section/field/value summary; never export individual observations.
  const rows: ViewCell[][] = [["Section", "Field", "Value"]];
  function flatten(v: unknown, path: string, section: string) {
    if (v === null || typeof v !== "object") {
      rows.push([
        section,
        path,
        v === null ? null : typeof v === "number" ? v : String(v),
      ]);
      return;
    }
    for (const [k, value] of Object.entries(v))
      flatten(value, path ? path + "." + k : k, section);
  }
  for (const [k, v] of Object.entries(report)) flatten(v, "", k);
  rows.push(["Dimensions", "Count", dimensions.length]);
  return {
    filename: prefix + ".csv",
    mime: "text/csv;charset=utf-8",
    text: rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n",
  };
}
