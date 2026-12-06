import { formatIsoDate } from "@/entities/day";
import type { chartLayout, chartSeries } from "@/shared/lib/chart";
import {
  ChartInsight,
  ChartLegend,
  TrendPlot,
  type TrendScrubPoint,
} from "@/shared/ui/trend-plot";

export function NutritionTrendSvg({
  layout,
  factSeries,
  targetSeries,
  overlayLabel = "Цель",
  overlayColor,
  overlayDash,
  color,
  label,
  fillId,
  maxLabel,
  minLabel,
  lastDate,
  guideY,
  endValue,
  insight,
  scrubPoints,
  plotClassName,
}: {
  layout: NonNullable<ReturnType<typeof chartLayout>>;
  factSeries: NonNullable<ReturnType<typeof chartSeries>>;
  targetSeries?: NonNullable<ReturnType<typeof chartSeries>>;
  overlayLabel?: string;
  overlayColor?: string;
  overlayDash?: string;
  color: string;
  label: string;
  fillId: string;
  maxLabel: string;
  minLabel: string;
  lastDate: string;
  guideY?: number;
  endValue?: string;
  insight?: string | null;
  scrubPoints?: ReadonlyArray<TrendScrubPoint>;
  plotClassName?: string;
}) {
  return (
    <div className="flex flex-col gap-3">
      {insight ? <ChartInsight>{insight}</ChartInsight> : null}
      <TrendPlot
        layout={layout}
        series={factSeries}
        overlay={targetSeries}
        overlayColor={overlayColor}
        overlayDash={overlayDash}
        color={color}
        fillId={`food-${fillId}`}
        ariaLabel={`${label} по дням`}
        maxLabel={maxLabel}
        minLabel={minLabel}
        endLabel={formatIsoDate(lastDate, "d MMM")}
        guideY={guideY}
        endValue={endValue}
        scrubPoints={scrubPoints}
        className={plotClassName}
      />
      <ChartLegend
        items={[
          { label, color, swatch: "line" },
          ...(targetSeries
            ? [
                {
                  label: overlayLabel,
                  color: overlayColor,
                  swatch: (overlayDash === "" ? "line" : "dash") as
                    | "line"
                    | "dash",
                },
              ]
            : []),
        ]}
      />
    </div>
  );
}
