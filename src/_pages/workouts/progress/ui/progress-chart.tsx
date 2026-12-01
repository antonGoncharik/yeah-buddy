import { formatRelative } from "@/entities/day";
import type { ProgressPoint } from "@/entities/workout";
import {
  formatSeconds,
  formatTonnage,
  formatWeight,
  metricPoints,
  metricValues,
  PROGRESS_SESSION_WEIGHT_HINT,
  type ProgressMetric,
} from "@/entities/workout";
import { chartShape } from "@/shared/lib/chart";
import { ChartEmpty } from "@/shared/ui/trend-plot";
import { ProgressChartPlot } from "./progress-chart-plot";
import { phaseMarks } from "./progress-phase-marks";

export function ProgressChart({
  points,
  metric = "weight",
}: {
  points: ProgressPoint[];
  metric?: ProgressMetric;
}) {
  const series = metricPoints(points, metric);
  const width = 320;
  const height = 176;
  const shape = chartShape(metricValues(series, metric), width, height, 16);
  if (!shape) {
    return <ChartEmpty>Ещё тренировка — и будет линия.</ChartEmpty>;
  }

  const last = series[series.length - 1];
  if (!last) {
    return null;
  }

  const unit =
    metric === "seconds"
      ? "с"
      : metric === "relative"
        ? ""
        : metric === "tonnage" || metric === "e1rm"
          ? "кг"
          : "кг";
  const formatValue =
    metric === "seconds"
      ? formatSeconds
      : metric === "relative"
        ? formatRelative
        : metric === "tonnage"
          ? formatTonnage
          : formatWeight;
  const marks = phaseMarks(series, shape.dots, width, 16);
  const values = metricValues(series, metric);
  const scrubPoints = series.map((point, index) => ({
    value: `${formatValue(values[index] ?? 0)}${unit ? ` ${unit}` : ""}`,
    sub: point.label,
  }));

  return (
    <div className="flex flex-col gap-3">
      {metric === "weight" ? (
        <p className="text-xs leading-relaxed text-muted-foreground">
          {PROGRESS_SESSION_WEIGHT_HINT}
        </p>
      ) : null}
      <ProgressChartPlot
        metric={metric}
        height={height}
        shape={shape}
        marks={marks}
        lastLabel={last.label}
        unit={unit}
        formatValue={formatValue}
        values={values}
        scrubPoints={scrubPoints}
        tonnageShape={null}
        tonnageLayout={null}
      />
      <ol className="flex flex-col gap-1.5">
        {series.slice(-6).map((point) => (
          <li
            key={`${point.date}-${point.label}-${point.weight}-${point.seconds}-${point.relative}-${point.tonnage}`}
            className="flex items-baseline justify-between gap-3 text-sm"
          >
            <span className="truncate text-muted-foreground">
              {point.label}
              {point.from_plan ? " · как план" : ""}
            </span>
            <span className="shrink-0 font-medium tabular-nums">
              {formatValue(
                metric === "seconds"
                  ? (point.seconds ?? 0)
                  : metric === "relative"
                    ? (point.relative ?? 0)
                    : metric === "tonnage"
                      ? (point.tonnage ?? 0)
                      : metric === "e1rm"
                        ? (point.e1rm ?? 0)
                        : point.weight,
              )}
              {unit ? ` ${unit}` : ""}
              {metric === "weight" && point.tonnage != null
                ? ` · тоннаж ${formatTonnage(point.tonnage)}`
                : ""}
              {metric === "weight" &&
              point.circle_tonnage != null &&
              point.tonnage != null &&
              point.circle_tonnage !== point.tonnage
                ? ` · круг ${formatTonnage(point.circle_tonnage)}`
                : ""}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
