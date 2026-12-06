import {
  formatBodyWeight,
  formatIsoDate,
  formatSignedBodyWeight,
} from "@/entities/day";
import {
  chartEma,
  chartInsight,
  chartMean,
  chartSeries,
  chartShape,
  chartSpan,
  chartY,
} from "@/shared/lib/chart";
import { ChartInsight, ChartLegend, TrendPlot } from "@/shared/ui/trend-plot";

export function ProgressBodyWeightChart({
  weights,
  from,
  to,
}: {
  weights: Array<{ date: string; weight: number }>;
  from: string | null;
  to: string;
}) {
  const points = weights.filter(
    (row) => (from == null || row.date >= from) && row.date <= to,
  );
  if (points.length < 2) {
    return null;
  }

  const values = points.map((row) => row.weight);
  const width = 320;
  const height = 128;
  const shape = chartShape(values, width, height, 14);
  if (!shape) {
    return null;
  }

  const emaValues =
    points.length >= 3
      ? chartEma(
          points.map((row) => ({ date: row.date, value: row.weight })),
          7,
        )
      : null;
  const emaSeries = emaValues ? chartSeries(emaValues, shape) : null;
  const lastEma = emaValues?.[emaValues.length - 1] ?? null;

  const first = points[0];
  const last = points[points.length - 1];
  const mean = chartMean(values);
  const span = chartSpan(values);
  const delta =
    first && last ? formatSignedBodyWeight(last.weight - first.weight) : null;

  return (
    <section className="flex flex-col gap-2.5 border-t border-border/70 pt-4">
      <div>
        <h3 className="text-sm font-medium text-foreground">Вес тела</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Рядом с силой — чтобы видеть рекомпозицию, а не только кг на штанге.
        </p>
      </div>
      <ChartInsight>
        {chartInsight([
          span && span.first !== span.last
            ? `${formatBodyWeight(span.first)} → ${formatBodyWeight(span.last)} кг`
            : null,
          delta ? delta : null,
          lastEma != null
            ? `тренд ${formatBodyWeight(lastEma)} кг`
            : mean != null
              ? `средний ${formatBodyWeight(mean)} кг`
              : null,
        ])}
      </ChartInsight>
      <TrendPlot
        layout={shape}
        series={shape}
        overlay={emaSeries ?? undefined}
        overlayColor="var(--primary)"
        overlayDash=""
        color="var(--foreground)"
        fillId="body-weight"
        ariaLabel="Вес тела за период"
        maxLabel={`${formatBodyWeight(shape.dataMax)} кг`}
        minLabel={`${formatBodyWeight(shape.dataMin)} кг`}
        endLabel={last ? formatIsoDate(last.date, "d MMM") : ""}
        guideY={
          mean != null && shape.dataMax !== shape.dataMin
            ? chartY(mean, shape)
            : undefined
        }
        endValue={last ? `${formatBodyWeight(last.weight)} кг` : undefined}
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
      <ChartLegend
        items={[
          { label: "Взвешивания", color: "var(--foreground)", swatch: "line" },
          ...(emaSeries
            ? [
                {
                  label: "Тренд (7 дн.)",
                  color: "var(--primary)",
                  swatch: "line" as const,
                },
              ]
            : []),
        ]}
      />
    </section>
  );
}
