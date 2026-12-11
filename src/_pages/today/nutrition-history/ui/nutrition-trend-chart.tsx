import {
  formatBodyWeight,
  formatIsoDate,
  historyWeightPoints,
} from "@/entities/day";
import type { DayHistoryRow } from "@/entities/nutrition";
import {
  formatKcal,
  formatMacro,
  type HistoryMetric,
  metricFact,
  metricInGoal,
  metricTarget,
  type NutritionMetric,
} from "@/entities/nutrition";
import {
  chartEma,
  chartInsight,
  chartLayout,
  chartMean,
  chartSeries,
  chartSpan,
  chartY,
} from "@/shared/lib/chart";
import { ChartEmpty } from "@/shared/ui/trend-plot";
import { NutritionTrendSvg } from "@/widgets/day";

const METRIC_COLOR: Record<HistoryMetric, string> = {
  protein: "var(--macro-protein)",
  fat: "var(--macro-fat)",
  carbs: "var(--macro-carbs)",
  kcal: "var(--primary)",
  weight: "var(--foreground)",
};

const METRIC_LABEL: Record<HistoryMetric, string> = {
  protein: "Белок",
  fat: "Жиры",
  carbs: "Углеводы",
  kcal: "Ккал",
  weight: "Вес",
};

export function NutritionTrendChart({
  days,
  metric,
}: {
  days: DayHistoryRow[];
  metric: HistoryMetric;
}) {
  if (metric === "weight") {
    return <WeightTrendChart days={days} />;
  }

  return <MacroTrendChart days={days} metric={metric} />;
}

function MacroTrendChart({
  days,
  metric,
}: {
  days: DayHistoryRow[];
  metric: NutritionMetric;
}) {
  const width = 320;
  const height = 176;
  const pad = 16;
  const facts = days.map((day) => metricFact(day, metric));
  const targets = days.map((day) => metricTarget(day, metric));
  const layout = chartLayout(
    [...facts, ...targets],
    days.length,
    width,
    height,
    pad,
  );
  const factSeries = layout ? chartSeries(facts, layout) : null;
  const targetSeries = layout ? chartSeries(targets, layout) : null;
  const last = days[days.length - 1];
  const mean = chartMean(facts);

  if (!layout || !factSeries || !targetSeries || !last) {
    return <ChartEmpty>Ещё день — и будет линия.</ChartEmpty>;
  }

  return (
    <NutritionTrendSvg
      layout={layout}
      factSeries={factSeries}
      targetSeries={targetSeries}
      color={METRIC_COLOR[metric]}
      label={METRIC_LABEL[metric]}
      fillId={metric}
      maxLabel={formatMetricValue(metric, Math.max(...facts))}
      minLabel={formatMetricValue(metric, Math.min(...facts))}
      lastDate={last.date}
      guideY={
        mean != null && layout.dataMax !== layout.dataMin
          ? chartY(mean, layout)
          : undefined
      }
      endValue={formatMetricValue(metric, metricFact(last, metric))}
      insight={macroInsight(metric, facts, targets)}
      scrubPoints={days.map((day) => ({
        value: formatMetricValue(metric, metricFact(day, metric)),
        sub: formatIsoDate(day.date, "d MMM"),
      }))}
    />
  );
}

function WeightTrendChart({ days }: { days: DayHistoryRow[] }) {
  const points = historyWeightPoints(days);
  const width = 320;
  const height = 176;
  const pad = 16;
  const values = points.map((point) => point.weight);
  const layout = chartLayout(values, points.length, width, height, pad);
  const factSeries = layout ? chartSeries(values, layout) : null;
  const emaValues =
    points.length >= 3
      ? chartEma(
          points.map((point) => ({ date: point.date, value: point.weight })),
          7,
        )
      : null;
  const emaSeries = layout && emaValues ? chartSeries(emaValues, layout) : null;
  const lastEma = emaValues?.[emaValues.length - 1] ?? null;
  const last = points[points.length - 1];
  const mean = chartMean(values);

  if (!layout || !factSeries || !last || points.length < 2) {
    return <ChartEmpty>Ещё одно взвешивание — и будет линия.</ChartEmpty>;
  }

  return (
    <NutritionTrendSvg
      layout={layout}
      factSeries={factSeries}
      targetSeries={emaSeries ?? undefined}
      overlayLabel="Тренд (7 дн.)"
      overlayColor="var(--primary)"
      overlayDash=""
      color={METRIC_COLOR.weight}
      label={METRIC_LABEL.weight}
      fillId="weight"
      maxLabel={`${formatBodyWeight(layout.dataMax)} кг`}
      minLabel={`${formatBodyWeight(layout.dataMin)} кг`}
      lastDate={last.date}
      guideY={
        mean != null && layout.dataMax !== layout.dataMin
          ? chartY(mean, layout)
          : undefined
      }
      endValue={`${formatBodyWeight(last.weight)} кг`}
      insight={weightInsight(values, lastEma)}
      scrubPoints={points.map((point, index) => {
        const trend = emaValues?.[index];
        return {
          value: `${formatBodyWeight(point.weight)} кг`,
          sub:
            trend != null
              ? `${formatIsoDate(point.date, "d MMM")} · тренд ${formatBodyWeight(trend)}`
              : formatIsoDate(point.date, "d MMM"),
        };
      })}
    />
  );
}

function macroInsight(
  metric: NutritionMetric,
  facts: number[],
  targets: number[],
): string | null {
  const mean = chartMean(facts);
  const targetMean = chartMean(targets);
  let hit = 0;
  let total = 0;
  const count = Math.min(facts.length, targets.length);
  for (let index = 0; index < count; index += 1) {
    const fact = facts[index];
    const target = targets[index];
    if (fact == null || target == null || target <= 0) {
      continue;
    }
    total += 1;
    if (metricInGoal(fact, target, metric)) {
      hit += 1;
    }
  }
  const hits = total === 0 ? null : { hit, total };

  return chartInsight([
    mean != null ? `Среднее ${formatMetricValue(metric, mean)}` : null,
    targetMean != null ? `цель ${formatMetricValue(metric, targetMean)}` : null,
    hits ? `в цели ${hits.hit} из ${hits.total}` : null,
  ]);
}

function weightInsight(
  values: number[],
  lastEma: number | null,
): string | null {
  const mean = chartMean(values);
  const span = chartSpan(values);
  return chartInsight([
    span
      ? `${formatBodyWeight(span.first)} → ${formatBodyWeight(span.last)} кг`
      : null,
    lastEma != null
      ? `тренд ${formatBodyWeight(lastEma)} кг`
      : mean != null
        ? `среднее ${formatBodyWeight(mean)} кг`
        : null,
  ]);
}

function formatMetricValue(metric: NutritionMetric, value: number): string {
  return metric === "kcal"
    ? `${formatKcal(value)} ккал`
    : `${formatMacro(value)} г`;
}
