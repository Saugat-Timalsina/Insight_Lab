import { test, expect, afterAll } from "vitest";
import { writeFileSync } from "node:fs";
import fixture from "../fixtures/audit-statistics-reference.json";
import { summarize } from "@/lib/statistics/numeric";
import {
  correlation,
  spearman,
  regression,
  welch,
  paired,
  anova,
  chiSquare,
} from "@/lib/analysis/statistics";
import {
  studentSurvival,
  studentCritical,
  fSurvival,
  gammaSurvival,
} from "@/lib/analysis/distributions";
const rows: {
  id: string;
  field: string;
  actual: number;
  expected: number;
  relativeError: number;
  pass: boolean;
}[] = [];
function compare(id: string, field: string, actual: number, expected: number) {
  const err = Math.abs(actual - expected),
    relativeError = err / Math.max(Math.abs(expected), 1e-300);
  const tail = field === "p" || /^(student|f|gamma):/.test(id);
  const pass =
    Number.isFinite(actual) &&
    (tail
      ? Math.abs(expected) < 1e-14
        ? err <= 1e-14
        : relativeError <= 2e-8
      : err <= 1e-11 || relativeError <= 2e-8);
  rows.push({ id, field, actual, expected, relativeError, pass });
  expect(pass, `${id}.${field}: actual ${actual}, expected ${expected}`).toBe(true);
}
for (const raw of fixture.methods)
  test(raw.id, () => {
    const f = structuredClone(raw) as {
      kind: string;
      id: string;
      x: number[];
      y: number[];
      groups: number[][];
      table: number[][];
      expected: Record<string, number>;
      sparse?: boolean;
    };
    let out: Record<string, number> = {};
    if (f.kind === "summary") {
      const s = summarize(f.x);
      for (const [k, v] of Object.entries(s))
        if (
          typeof v === "object" &&
          v &&
          "available" in v &&
          v.available &&
          "value" in v &&
          typeof v.value === "number"
        )
          out[k] = v.value;
    }
    if (f.kind === "pearson") {
      const r = correlation(f.x, f.y, 0.95);
      out = {
        r: r.r.available ? r.r.value : NaN,
        p: r.p.available ? r.p.value : NaN,
        ...(r.ci.available ? r.ci.value : {}),
      };
    }
    if (f.kind === "spearman") {
      const r = spearman(f.x, f.y, 819271);
      out = {
        rho: r.rho.available ? r.rho.value : NaN,
        p: r.p.available ? r.p.value : NaN,
      };
    }
    if (f.kind === "regression") {
      const r = regression(f.x, f.y, 0.95);
      out = {
        slope: r.slope,
        intercept: r.intercept,
        p: r.p.available ? r.p.value : NaN,
        slopeSE: r.slopeSE,
        interceptSE: r.interceptSE,
        slopeLower: r.slopeCI.available ? r.slopeCI.value.lower : NaN,
        slopeUpper: r.slopeCI.available ? r.slopeCI.value.upper : NaN,
        r2: r.r2.available ? r.r2.value : NaN,
      };
    }
    if (f.kind === "welch" || f.kind === "paired") {
      const r = f.kind === "welch" ? welch(f.x, f.y, 0.95) : paired(f.x, f.y, 0.95);
      out = { ...r, ...(r.ci.available ? r.ci.value : {}) } as unknown as Record<
        string,
        number
      >;
    }
    if (f.kind === "anova") out = anova(f.groups);
    if (f.kind === "chi") {
      const r = chiSquare(f.table);
      out = { stat: r.stat, df: r.df, p: r.p.available ? r.p.value : NaN, v: r.v };
      expect(r.sparse).toBe(f.sparse);
      if (f.sparse) delete f.expected.p;
    }
    for (const [k, v] of Object.entries(f.expected)) compare(f.id, k, out[k]!, v);
  });
for (const f of fixture.probabilities)
  test(`${f.kind} ${f.args.join(",")}`, () => {
    const a = f.args;
    const v =
      f.kind === "student"
        ? studentSurvival(a[0]!, a[1]!)
        : f.kind === "critical"
          ? studentCritical(a[0]!, a[1]!)
          : f.kind === "f"
            ? fSurvival(a[0]!, a[1]!, a[2]!)
            : gammaSurvival(a[0]!, a[1]!);
    compare(f.kind + ":" + a.join(","), "value", v, f.expected);
  });
afterAll(() => {
  if (process.env.INSIGHTLAB_AUDIT_EVIDENCE !== "1") return;
  writeFileSync(
    "work/audit/statistical-comparisons.json",
    JSON.stringify(
      {
        comparisons: rows.length,
        failed: rows.filter((r) => !r.pass),
        worstRelativeAboveFloor: rows
          .filter((r) => r.expected > 1e-11)
          .sort((a, b) => b.relativeError - a.relativeError)
          .slice(0, 5),
        rows,
      },
      null,
      2,
    ) + "\n",
  );
});
