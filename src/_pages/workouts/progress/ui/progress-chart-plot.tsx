import type { ProgressMetric } from "@/entities/workout";
import { formatTonnage } from "@/entities/workout";
import type { chartLayout, chartSeries, chartShape } from "@/shared/lib/chart";
import { chartInsight, chartMean, chartSpan, chartY } from "@/shared/lib/chart";
import {
  ChartInsight,
  ChartLegend,
  TrendPlot,
  type TrendScrubPoint,
} from "@/shared/ui/trend-plot";
import type { phaseMarks } from "./progress-phase-marks";

type ChartShape = NonNullable<ReturnType<typeof chartShape>>;
type ChartSeries = NonNullable<ReturnType<typeof chartSeries>>;
type ChartLayout = NonNullable<ReturnType<typeof chartLayout>>;
type PhaseMark = ReturnType<typeof phaseMarks>[number];

export function ProgressChartPlot({
  metric,
  height,
  shape,
  marks,
  lastLabel,
  unit,
  formatValue,
  values,
  scrubPoints,
  tonnageShape,
  tonnageLayout,
}: {
  metric: ProgressMetric;
  height: number;
  shape: ChartShape;
  marks: PhaseMark[];
  lastLabel: string;
  unit: string;
  formatValue: (value: number) => string;
  values: number[];
  scrubPoints?: ReadonlyArray<TrendScrubPoint>;
  tonnageShape: ChartSeries | null;
  tonnageLayout: ChartLayout | null;
}) {
  const showTonnage = tonnageShape != null && tonnageLayout != null;
  const seriesLabel =
    metric === "seconds"
      ? "Удержание"
      : metric === "relative"
        ? "К весу тела"
        : metric === "tonnage"
          ? "Тоннаж за тренировку"
          : metric === "e1rm"
            ? "Оценка максимума"
            : "Тяжёлый рабочий";
  const mean = chartMean(values);
  const last = values[values.length - 1];
  const withUnit = (value: number) =>
    `${formatValue(value)}${unit ? ` ${unit}` : ""}`;
  const insight = progressInsight(metric, values, withUnit);

  return (
    <div className="flex flex-col gap-3">
      {insight ? <ChartInsight>{insight}</ChartInsight> : null}
      <TrendPlot
        layout={shape}
        series={shape}
        overlay={showTonnage ? tonnageShape : undefined}
        color="var(--primary)"
        fillId={`gym-${metric}`}
        ariaLabel={
          metric === "seconds"
            ? "Прогресс удержания"
            : metric === "relative"
              ? "Прогресс к весу тела"
              : metric === "tonnage"
                ? "Прогресс тоннажа"
                : metric === "e1rm"
                  ? "Прогресс оценки максимума"
                  : "Прогресс тяжёлого рабочего веса"
        }
        maxLabel={withUnit(shape.dataMax)}
        minLabel={withUnit(shape.dataMin)}
        endLabel={lastLabel}
        extraMaxLabel={
          showTonnage ? formatTonnage(tonnageLayout.dataMax) : undefined
        }
        guideY={
          mean != null && shape.dataMax !== shape.dataMin
            ? chartY(mean, shape)
            : undefined
        }
        endValue={last != null ? withUnit(last) : undefined}
        scrubPoints={scrubPoints}
      >
        {marks.map((mark) => (
          <g key={`phase-${mark.x}-${mark.label}`}>
            <line
              x1={mark.x}
              x2={mark.x}
              y1="28"
              y2={height - 16}
              className="stroke-muted-foreground/35"
              strokeWidth="1"
            />
            <text
              x={mark.x}
              y="22"
              textAnchor={mark.anchor}
              className="fill-muted-foreground text-[10px]"
            >
              {mark.label}
            </text>
          </g>
        ))}
      </TrendPlot>
      <ChartLegend
        items={[
          { label: seriesLabel, color: "var(--primary)", swatch: "line" },
          ...(showTonnage
            ? [{ label: "Тоннаж", swatch: "dash" as const }]
            : []),
        ]}
      />
    </div>
  );
}

function progressInsight(
  metric: ProgressMetric,
  values: number[],
  format: (value: number) => string,
): string | null {
  const mean = chartMean(values);
  const span = chartSpan(values);
  const weightLabel =
    metric === "seconds"
      ? "удержание"
      : metric === "relative"
        ? "к весу тела"
        : metric === "tonnage"
          ? "тоннаж"
          : metric === "e1rm"
            ? "оценка максимума"
            : "тяжёлый рабочий";
  return chartInsight([
    span && span.first !== span.last
      ? `${weightLabel} ${format(span.first)} → ${format(span.last)}`
      : null,
    mean != null ? `среднее ${format(mean)}` : null,
  ]);
}
