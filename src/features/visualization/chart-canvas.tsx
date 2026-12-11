"use client";
import { useId, useRef, useState, useEffect, memo } from "react";
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  LineChart,
  Line,
} from "recharts";
import type { ChartModel, PlotData } from "@/types/visualization";
import {
  plotGeometry,
  denseScatterGeometry,
  palette,
  lineDashes,
  formatValue,
  shortLabel,
  domain,
  scale,
  timeDomain,
} from "@/lib/visualization/svg";
type ReferenceLine = { slope: number; intercept: number; label: string };
function CustomPlot({
  plot,
  width,
  referenceLine,
}: {
  plot: PlotData;
  width: number;
  referenceLine?: ReferenceLine | undefined;
}) {
  const id = useId();
  const plotTitle =
    plot.kind === "box"
      ? "Box plot of eligible distributions"
      : plot.kind === "scatter"
        ? "Scatterplot with bounded display points and full-data table"
        : plot.kind === "histogram"
          ? "Histogram with explicit bin boundaries"
          : "Pairwise Pearson correlation heatmap";
  return (
    <svg
      className="custom-plot"
      viewBox={`0 0 ${width} 420`}
      style={{ width, height: 420 }}
      role="img"
      aria-label={plotTitle}
      aria-describedby={id + "-desc"}
    >
      <title id={id + "-title"}>
        {plot.kind === "box"
          ? "Box plot of eligible distributions"
          : plot.kind === "scatter"
            ? "Scatterplot with bounded display points and full-data table"
            : plot.kind === "histogram"
              ? "Histogram with explicit bin boundaries"
              : "Pairwise Pearson correlation heatmap"}
      </title>
      <desc id={id + "-desc"}>
        Numerical values and unavailable reasons are available in the keyboard-accessible
        table below. For a heatmap, row and column numbers refer to the variable key.
      </desc>
      {(plot.kind === "scatter"
        ? denseScatterGeometry(plot, width)
        : plotGeometry(plot, width)
      ).map((m, i) => {
        switch (m.tag) {
          case "text":
            return (
              <text
                key={i}
                x={m.x}
                y={m.y}
                fill={m.fill}
                fontSize={m.size}
                textAnchor={m.anchor}
              >
                {m.text}
              </text>
            );
          case "line":
            return (
              <line
                key={i}
                x1={m.x1}
                x2={m.x2}
                y1={m.y1}
                y2={m.y2}
                stroke={m.stroke}
                strokeDasharray={m.dash}
              />
            );
          case "rect":
            return (
              <rect
                key={i}
                x={m.x}
                y={m.y}
                width={m.width}
                height={m.height}
                fill={m.fill}
                stroke={m.stroke}
              />
            );
          case "circle":
            return <circle key={i} cx={m.cx} cy={m.cy} r={m.r} fill={m.fill} />;
          case "path":
            return (
              <path
                key={i}
                d={m.d}
                fill={m.fill ?? "none"}
                stroke={m.stroke}
                strokeWidth={m.strokeWidth ?? 2}
                data-testid={plot.kind === "scatter" ? "dense-scatter-path" : undefined}
                strokeDasharray={m.dash}
              />
            );
        }
      })}
      {plot.kind === "scatter" && referenceLine && (
        <line
          x1={80}
          x2={width - 35}
          y1={scale(
            referenceLine.intercept + referenceLine.slope * plot.xDomain[0],
            domain(plot.yDomain),
            350,
            30,
          )}
          y2={scale(
            referenceLine.intercept + referenceLine.slope * plot.xDomain[1],
            domain(plot.yDomain),
            350,
            30,
          )}
          stroke="#A33B20"
          strokeWidth={2}
          strokeDasharray="7 3"
        >
          <title>{referenceLine.label}</title>
        </line>
      )}
    </svg>
  );
}
export const ChartCanvas = memo(function ChartCanvas({
  model,
  compact = false,
  referenceLine,
}: {
  model: ChartModel;
  compact?: boolean;
  referenceLine?: ReferenceLine | undefined;
}) {
  const container = useRef<HTMLDivElement>(null),
    [width, setWidth] = useState(800);
  useEffect(() => {
    if (!container.current) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) setWidth(Math.max(300, entry.contentRect.width));
    });
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);
  const p = model.plot;
  if (!p) return null;
  const groups =
    p.kind === "scatter"
      ? p.groups
      : p.kind === "line"
        ? p.series.map((s) => s.group)
        : [];
  return (
    <figure className="studio-figure" aria-label={model.title}>
      <div className="chart-axis-names">
        <span>Y: {model.yLabel}</span>
        <span>X: {model.xLabel}</span>
      </div>
      <div
        ref={container}
        className="studio-chart"
        tabIndex={0}
        role="region"
        aria-label="Chart canvas; statistical charts may scroll horizontally"
        data-testid="chart-canvas"
        data-chart-kind={p.kind}
      >
        {p.kind === "box" ||
        p.kind === "heatmap" ||
        p.kind === "histogram" ||
        (p.kind === "scatter" && (compact || p.points.length > 400)) ? (
          <CustomPlot
            plot={p}
            referenceLine={referenceLine}
            width={Math.max(
              width,
              p.kind === "heatmap"
                ? 135 + p.columns.length * 65
                : p.kind === "box"
                  ? 115 + p.items.length * 85
                  : 300,
            )}
          />
        ) : (
          <ResponsiveContainer
            width={
              p.kind === "bar" && !compact
                ? Math.max(width, p.items.length * 100 + 100)
                : "100%"
            }
            height="100%"
            minWidth={0}
          >
            {p.kind === "scatter" ? (
              <ScatterChart
                margin={{ top: 20, right: 25, bottom: 20, left: 15 }}
                accessibilityLayer
              >
                <CartesianGrid stroke="#DCE5E8" />
                <XAxis
                  type="number"
                  dataKey="x"
                  domain={domain(p.xDomain)}
                  tickFormatter={formatValue}
                  name={model.xLabel}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  domain={domain(p.yDomain)}
                  tickFormatter={formatValue}
                  name={model.yLabel}
                />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3" }}
                  formatter={(v) => (typeof v === "number" ? formatValue(v) : String(v))}
                />
                {p.groups.map((g, i) => (
                  <Scatter
                    key={g}
                    name={`${i + 1}. ${shortLabel(g)}`}
                    data={p.points.filter((p) => p.group === g)}
                    fill={palette[i % 8]!}
                    shape={
                      (
                        [
                          "circle",
                          "square",
                          "triangle",
                          "diamond",
                          "cross",
                          "star",
                          "wye",
                          "circle",
                        ] as const
                      )[i % 8]!
                    }
                    fillOpacity={0.8}
                    isAnimationActive={false}
                  />
                ))}
              </ScatterChart>
            ) : p.kind === "bar" ? (
              <BarChart
                data={p.items.map((p, i) => ({
                  ...p,
                  label: shortLabel(p.category, 18),
                  index: i + 1,
                }))}
                margin={{ top: 20, right: 20, bottom: 40, left: 10 }}
                accessibilityLayer
              >
                <CartesianGrid stroke="#DCE5E8" vertical={false} />
                <XAxis
                  dataKey="label"
                  interval={0}
                  angle={-25}
                  textAnchor="end"
                  height={55}
                  tick={{ fontSize: 11 }}
                />
                <YAxis
                  domain={domain(
                    p.items.map((p) => p.value),
                    true,
                  )}
                  tickFormatter={formatValue}
                />
                <Tooltip
                  formatter={(v) => (typeof v === "number" ? formatValue(v) : String(v))}
                />
                <Bar
                  dataKey="value"
                  name={model.yLabel}
                  fill="#0F766E"
                  isAnimationActive={false}
                />
              </BarChart>
            ) : (
              <LineChart
                margin={{ top: 20, right: 25, bottom: 20, left: 15 }}
                accessibilityLayer
              >
                <CartesianGrid stroke="#DCE5E8" />
                <XAxis
                  type="number"
                  dataKey="time"
                  scale="time"
                  domain={timeDomain(
                    p.series.flatMap((s) => s.points.map((p) => p.time)),
                    p.period,
                  )}
                  tickFormatter={(v) => new Date(Number(v)).toISOString().split("T")[0]!}
                />
                <YAxis domain={domain(p.domain)} tickFormatter={formatValue} />
                <Tooltip
                  labelFormatter={(v) =>
                    typeof v === "number"
                      ? new Date(v).toISOString().split("T")[0]!
                      : String(v)
                  }
                />
                {p.series.map((s, i) => {
                  const data = s.points.flatMap((p, j) =>
                    p.gapBefore
                      ? [{ time: (s.points[j - 1]!.time + p.time) / 2, value: null }, p]
                      : [p],
                  );
                  return (
                    <Line
                      key={s.group}
                      data={data}
                      type="linear"
                      dataKey="value"
                      name={`${i + 1}. ${shortLabel(s.group)}`}
                      stroke={palette[i % 8]!}
                      strokeWidth={2}
                      strokeDasharray={lineDashes[i % 8]!}
                      dot={{ r: 2 }}
                      connectNulls={false}
                      isAnimationActive={false}
                    />
                  );
                })}
              </LineChart>
            )}
          </ResponsiveContainer>
        )}
      </div>
      {referenceLine && (
        <figcaption className="small-copy">
          Dashed rust line: {referenceLine.label}.
        </figcaption>
      )}
      {!!groups.length && (
        <figcaption className="studio-legend">
          {groups.map((g, i) =>
            p.kind === "scatter" &&
            !p.points.some((point) => point.group === g) ? null : (
              <span key={g}>
                {p.kind === "line" ? (
                  <svg width="32" height="12" aria-hidden="true">
                    <line
                      x1="0"
                      x2="32"
                      y1="6"
                      y2="6"
                      stroke={palette[i % 8]}
                      strokeWidth={2}
                      strokeDasharray={lineDashes[i % 8]}
                    />
                  </svg>
                ) : (
                  <span aria-hidden="true" style={{ color: palette[i % 8] }}>
                    {["●", "■", "▲", "◆", "✚", "★", "✳"][i % 7]}
                  </span>
                )}{" "}
                {i + 1}. {g}
              </span>
            ),
          )}
        </figcaption>
      )}
      {p.kind === "heatmap" && (
        <figcaption className="variable-key">
          {p.columns.map((c, i) => (
            <span key={c.id}>
              {i + 1}. {c.name}
            </span>
          ))}
          <p>
            Positive / negative signs and numeric labels carry meaning independently of
            color. Pairwise n and unavailable reasons are in the table.
          </p>
        </figcaption>
      )}
      <p className="small-copy">
        Inspect numerical values using the table below. Axis labels are shown above the
        canvas; long tick labels are shortened. Dense category and matrix charts scroll
        horizontally within the canvas.
      </p>
    </figure>
  );
});
