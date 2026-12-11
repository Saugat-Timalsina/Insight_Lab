import type { ChartModel, PlotData } from "@/types/visualization";
export const palette = [
  "#0F766E",
  "#1D4ED8",
  "#A33B20",
  "#6D28D9",
  "#92400E",
  "#334155",
  "#BE185D",
  "#166534",
];
export const lineDashes = [
  "",
  "7 3",
  "2 3",
  "10 3 2 3",
  "1 2",
  "8 2 1 2",
  "4 2 4 6",
  "12 3",
];
export const shortLabel = (s: string, n = 28) =>
  s.length > n ? s.slice(0, n - 1) + "…" : s;
export const formatValue = (n: number) =>
  n === 0
    ? "0"
    : Math.abs(n) < 0.001 || Math.abs(n) >= 1e7
      ? n.toExponential(3)
      : n.toLocaleString("en-US", { maximumSignificantDigits: 5 });
export function domain(values: number[], zero = false): [number, number] {
  let min = Math.min(...values),
    max = Math.max(...values);
  if (zero) {
    min = Math.min(0, min);
    max = Math.max(0, max);
  }
  if (min === max) {
    const step = min === 0 ? 1 : Math.abs(min) * 0.1;
    min -= step;
    max += step;
  }
  return [min, max];
}
export function timeDomain(
  values: number[],
  unit: "day" | "month" | "year",
): [number, number] {
  const min = Math.min(...values),
    max = Math.max(...values);
  if (min !== max) return [min, max];
  const before = new Date(min),
    after = new Date(max);
  if (unit === "day") {
    before.setUTCDate(before.getUTCDate() - 1);
    after.setUTCDate(after.getUTCDate() + 1);
  } else if (unit === "month") {
    before.setUTCMonth(before.getUTCMonth() - 1);
    after.setUTCMonth(after.getUTCMonth() + 1);
  } else {
    before.setUTCFullYear(before.getUTCFullYear() - 1);
    after.setUTCFullYear(after.getUTCFullYear() + 1);
  }
  return [before.getTime(), after.getTime()];
}
export function scale(
  value: number,
  bounds: [number, number],
  start: number,
  end: number,
) {
  if (bounds[0] === bounds[1]) return (start + end) / 2;
  const span = bounds[1] - bounds[0],
    t = Number.isFinite(span)
      ? (value - bounds[0]) / span
      : (value / 2 - bounds[0] / 2) / (bounds[1] / 2 - bounds[0] / 2);
  return start + t * (end - start);
}
export type SvgMark =
  | {
      tag: "line";
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      stroke: string;
      dash?: string | undefined;
    }
  | {
      tag: "rect";
      x: number;
      y: number;
      width: number;
      height: number;
      fill: string;
      stroke?: string;
    }
  | { tag: "circle"; cx: number; cy: number; r: number; fill: string }
  | {
      tag: "path";
      d: string;
      stroke: string;
      dash?: string | undefined;
      fill?: string;
      strokeWidth?: number;
    }
  | {
      tag: "text";
      x: number;
      y: number;
      text: string;
      fill?: string;
      size?: number;
      anchor?: "start" | "middle" | "end";
    };
export function plotGeometry(plot: PlotData, width = 900, height = 420): SvgMark[] {
  const marks: SvgMark[] = [],
    left = 80,
    right = width - 35,
    top = 30,
    bottom = height - 70;
  const text = (
    x: number,
    y: number,
    value: string,
    size = 12,
    anchor: "start" | "middle" | "end" = "start",
    fill = "#334155",
  ) => marks.push({ tag: "text", x, y, text: value, size, anchor, fill });
  const line = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    stroke = "#64748B",
    dash?: string,
  ) => marks.push({ tag: "line", x1, y1, x2, y2, stroke, dash });
  function axes(x: [number, number] | null, y: [number, number]) {
    for (let i = 0; i <= 4; i++) {
      const value = y[0] + (y[1] - y[0]) * (i / 4),
        py = scale(value, y, bottom, top);
      line(left, py, right, py, "#DCE5E8");
      text(left - 8, py + 4, formatValue(value), 11, "end");
    }
    line(left, top, left, bottom);
    line(left, bottom, right, bottom);
    if (x)
      for (let i = 0; i <= (x[0] === x[1] ? 0 : 4); i++) {
        const value = x[0] + (x[1] - x[0]) * (i / 4);
        text(scale(value, x, left, right), bottom + 22, formatValue(value), 11, "middle");
      }
  }
  if (plot.kind === "heatmap") {
    const n = plot.columns.length,
      gridLeft = 135,
      gridTop = 85,
      cellW = (width - gridLeft - 20) / n,
      cellH = (height - gridTop - 20) / n;
    plot.columns.forEach((c, i) => {
      text(gridLeft + i * cellW + cellW / 2, gridTop - 10, `${i + 1}`, 12, "middle");
      text(
        gridLeft - 8,
        gridTop + i * cellH + cellH / 2,
        `${i + 1}. ${shortLabel(c.name, 15)}`,
        11,
        "end",
      );
    });
    for (const c of plot.cells) {
      const v = c.r.available ? c.r.value : null,
        dark = v !== null && Math.abs(v) > 0.6,
        fill =
          v === null
            ? "#F1F5F9"
            : dark
              ? v < 0
                ? "#92400E"
                : "#0F766E"
              : v < 0
                ? "#FEF3C7"
                : "#D9EFEB",
        x = gridLeft + c.j * cellW,
        y = gridTop + c.i * cellH;
      marks.push({
        tag: "rect",
        x,
        y,
        width: cellW - 2,
        height: cellH - 2,
        fill,
        stroke: "#FFFFFF",
      });
      text(
        x + cellW / 2,
        y + cellH / 2 - 2,
        v === null ? "N/A" : v.toFixed(2),
        n > 8 ? 9 : 13,
        "middle",
        dark ? "#FFFFFF" : "#0C2135",
      );
      text(
        x + cellW / 2,
        y + cellH / 2 + 10,
        "n=" + c.n,
        n > 8 ? 9 : 10,
        "middle",
        dark ? "#FFFFFF" : "#334155",
      );
    }
    text(gridLeft, 25, "Pearson r: signed values, pairwise n; N/A = unavailable", 12);
  } else if (plot.kind === "box") {
    const y = domain(plot.domain),
      step = (right - left) / plot.items.length;
    axes(null, y);
    plot.items.forEach((b, i) => {
      const x = left + (i + 0.5) * step,
        w = Math.min(55, step * 0.5),
        py = (v: number) => scale(v, y, bottom, top);
      line(x, py(b.low), x, py(b.high), "#0F766E");
      line(x - w / 3, py(b.low), x + w / 3, py(b.low), "#0F766E");
      line(x - w / 3, py(b.high), x + w / 3, py(b.high), "#0F766E");
      marks.push({
        tag: "rect",
        x: x - w / 2,
        y: py(b.q3),
        width: w,
        height: Math.max(1, py(b.q1) - py(b.q3)),
        fill: "#D9EFEB",
        stroke: "#0F766E",
      });
      line(x - w / 2, py(b.median), x + w / 2, py(b.median), "#0C2135");
      for (const v of b.outliers)
        marks.push({ tag: "circle", cx: x, cy: py(v), r: 3, fill: "#A33B20" });
      text(x, bottom + 20, shortLabel(b.group, 15), 11, "middle");
      text(x, bottom + 37, "n=" + b.n, 10, "middle");
    });
  } else if (plot.kind === "histogram") {
    const x: [number, number] = [plot.bins[0]!.lower, plot.bins.at(-1)!.upper],
      y = domain([0, ...plot.bins.map((b) => b.count)], true);
    axes(x, y);
    for (const b of plot.bins) {
      const px = scale(b.lower, x, left, right),
        end = scale(b.upper, x, left, right),
        py = scale(b.count, y, bottom, top);
      marks.push({
        tag: "rect",
        x: x[0] === x[1] ? left : px + 1,
        y: py,
        width: x[0] === x[1] ? right - left : Math.max(1, end - px - 2),
        height: bottom - py,
        fill: "#0F766E",
      });
    }
  } else if (plot.kind === "bar") {
    const y = domain(
        plot.items.map((b) => b.value),
        true,
      ),
      step = (right - left) / plot.items.length;
    axes(null, y);
    const zero = scale(0, y, bottom, top);
    line(left, zero, right, zero, "#334155");
    plot.items.forEach((b, i) => {
      const py = scale(b.value, y, bottom, top),
        x = left + i * step + step * 0.15;
      marks.push({
        tag: "rect",
        x,
        y: Math.min(py, zero),
        width: step * 0.7,
        height: Math.max(1, Math.abs(zero - py)),
        fill: "#0F766E",
      });
      text(x + step * 0.35, bottom + 20, shortLabel(b.category, 13), 11, "middle");
    });
  } else if (plot.kind === "scatter") {
    const x = domain(plot.xDomain),
      y = domain(plot.yDomain);
    axes(x, y);
    for (const p of plot.points) {
      const i = plot.groups.indexOf(p.group);
      if (plot.groups.length > 1)
        text(
          scale(p.x, x, left, right),
          scale(p.y, y, bottom, top),
          String(i + 1),
          10,
          "middle",
          palette[i % 8]!,
        );
      else
        marks.push({
          tag: "circle",
          cx: scale(p.x, x, left, right),
          cy: scale(p.y, y, bottom, top),
          r: 3.5,
          fill: palette[i % 8]!,
        });
    }
  } else {
    const points = plot.series.flatMap((s) => s.points),
      x = timeDomain(
        points.map((p) => p.time),
        plot.period,
      ),
      y = domain(plot.domain);
    axes(null, y);
    for (let i = 0; i <= 4; i++) {
      const time = x[0] + ((x[1] - x[0]) * i) / 4;
      text(
        scale(time, x, left, right),
        bottom + 24,
        new Date(time).toISOString().split("T")[0]!,
        10,
        "middle",
      );
    }
    plot.series.forEach((s, i) => {
      let d = "";
      for (const [j, p] of s.points.entries()) {
        const px = scale(p.time, x, left, right),
          py = scale(p.value, y, bottom, top);
        d +=
          (j === 0 || p.gapBefore ? "M" : "L") +
          px.toFixed(2) +
          "," +
          py.toFixed(2) +
          " ";
        marks.push({ tag: "circle", cx: px, cy: py, r: 2.5, fill: palette[i % 8]! });
      }
      marks.push({ tag: "path", d, stroke: palette[i % 8]!, dash: lineDashes[i % 8] });
    });
  }
  return marks;
}
export function denseScatterGeometry(
  plot: Extract<PlotData, { kind: "scatter" }>,
  width: number,
  height = 420,
): SvgMark[] {
  const marks = plotGeometry({ ...plot, points: [] }, width, height),
    xBounds = domain(plot.xDomain),
    yBounds = domain(plot.yDomain);
  plot.groups.forEach((group, i) => {
    const polygon = (x: number, y: number, points: [number, number][]) =>
      "M" +
      points
        .map(([dx, dy]) => (x + dx).toFixed(2) + "," + (y + dy).toFixed(2))
        .join("L") +
      "Z";
    const parts = plot.points
      .filter((p) => p.group === group)
      .map((p) => {
        const x = scale(p.x, xBounds, 80, width - 35),
          y = scale(p.y, yBounds, height - 70, 30),
          px = x.toFixed(2),
          py = y.toFixed(2);
        if (i === 0) return `M${(x - 3).toFixed(2)},${py}a3,3 0 1,0 6,0a3,3 0 1,0 -6,0Z`;
        if (i === 1)
          return polygon(x, y, [
            [-3, -3],
            [3, -3],
            [3, 3],
            [-3, 3],
          ]);
        if (i === 2)
          return polygon(x, y, [
            [0, -4],
            [4, 3],
            [-4, 3],
          ]);
        if (i === 3)
          return polygon(x, y, [
            [0, -4],
            [4, 0],
            [0, 4],
            [-4, 0],
          ]);
        if (i === 4)
          return polygon(x, y, [
            [-4, -1],
            [-1, -1],
            [-1, -4],
            [1, -4],
            [1, -1],
            [4, -1],
            [4, 1],
            [1, 1],
            [1, 4],
            [-1, 4],
            [-1, 1],
            [-4, 1],
          ]);
        if (i === 5)
          return polygon(
            x,
            y,
            Array.from({ length: 10 }, (_, j) => {
              const angle = -Math.PI / 2 + (j * Math.PI) / 5,
                r = j % 2 ? 1.8 : 4;
              return [Math.cos(angle) * r, Math.sin(angle) * r] as [number, number];
            }),
          );
        return `M${px},${(y - 4).toFixed(2)}L${px},${py}L${(x + 4).toFixed(2)},${(y + 3).toFixed(2)}M${px},${py}L${(x - 4).toFixed(2)},${(y + 3).toFixed(2)}`;
      });
    marks.push({
      tag: "path",
      d: parts.join(" "),
      stroke: palette[i % 8]!,
      fill: i === 6 ? "none" : palette[i % 8]!,
      strokeWidth: i === 6 ? 1.5 : 0.5,
    });
  });
  return marks;
}

export const escapeXml = (value: string) =>
  value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, " ")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
export function chartSvg(model: ChartModel): string {
  if (!model.plot || model.unavailable)
    throw new Error("Build an available chart first.");
  const marks = plotGeometry(model.plot, 1000, 470)
    .map((m) => {
      if (m.tag === "text")
        return `<text x="${m.x}" y="${m.y}" fill="${m.fill ?? "#334155"}" font-size="${m.size ?? 12}" text-anchor="${m.anchor ?? "start"}">${escapeXml(m.text)}</text>`;
      if (m.tag === "line")
        return `<line x1="${m.x1}" x2="${m.x2}" y1="${m.y1}" y2="${m.y2}" stroke="${m.stroke}"${m.dash ? ` stroke-dasharray="${m.dash}"` : ""}/>`;
      if (m.tag === "rect")
        return `<rect x="${m.x}" y="${m.y}" width="${m.width}" height="${m.height}" fill="${m.fill}" stroke="${m.stroke ?? "none"}"/>`;
      if (m.tag === "circle")
        return `<circle cx="${m.cx}" cy="${m.cy}" r="${m.r}" fill="${m.fill}"/>`;
      return `<path d="${m.d}" fill="none" stroke="${m.stroke}" stroke-width="2" stroke-dasharray="${m.dash ?? ""}"/>`;
    })
    .join("");
  const groups =
    model.plot.kind === "scatter"
      ? model.plot.groups
      : model.plot.kind === "line"
        ? model.plot.series.map((s) => s.group)
        : [];
  const legend = groups
    .map(
      (g, i) =>
        `${model.plot?.kind === "line" ? `<line x1="${70 + (i % 4) * 235}" x2="${96 + (i % 4) * 235}" y1="${586 + Math.floor(i / 4) * 18}" y2="${586 + Math.floor(i / 4) * 18}" stroke="${palette[i % 8]}" stroke-dasharray="${lineDashes[i % 8]}"/>` : ""}<text x="${105 + (i % 4) * 235}" y="${590 + Math.floor(i / 4) * 18}" fill="${palette[i % 8]}" font-size="11">${i + 1}. ${escapeXml(shortLabel(g, 28))}</text>`,
    )
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="690" viewBox="0 0 1000 690" role="img"><title>${escapeXml(model.title)}</title><desc>${escapeXml(model.summary.join(" "))}</desc><rect width="1000" height="690" fill="#FFFFFF"/><g font-family="Arial, sans-serif"><text x="50" y="32" fill="#0C2135" font-size="22">${escapeXml(shortLabel(model.title, 72))}</text><text x="50" y="54" font-size="12" fill="#475569">InsightLab · ${model.sourceKind === "synthetic" ? "Synthetic fictional data" : "Local dataset"} · source rows ${model.counts.total} · eligible ${model.counts.eligible} · displayed marks ${model.counts.displayed}</text><g transform="translate(0,70)">${marks}</g><text x="500" y="560" text-anchor="middle" font-size="13">${escapeXml(shortLabel(model.xLabel, 100))}</text><text x="12" y="85" font-size="12">${escapeXml(shortLabel(model.yLabel, 90))}</text>${legend}<text x="50" y="650" fill="#475569" font-size="11">${escapeXml(shortLabel(model.summary[0] ?? "Read the accompanying full methodology and visualization data.", 140))}</text><text x="50" y="671" fill="#475569" font-size="11">${model.plot.kind === "scatter" && model.counts.displayed < model.counts.eligible ? "Deterministic display sample; statistics/table use full eligible data. " : ""}Exploratory; no causal or validity claim. See methodology JSON for exclusions and policies.</text></g></svg>`;
}
