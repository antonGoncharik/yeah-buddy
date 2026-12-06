"use client";

import { Children, isValidElement, type ReactNode, useState } from "react";
import { formatG } from "@/entities/ai";
import type { FoodShare } from "@/entities/day";
import { formatIsoDate } from "@/entities/day";
import {
  chartEma,
  chartForecastOverlay,
  chartInsight,
  chartLayoutForValues,
  chartMean,
  chartSeries,
  chartShape,
  chartSpan,
  chartY,
} from "@/shared/lib/chart";
import { haptic } from "@/shared/lib/telegram";
import { FoldChevron } from "@/shared/ui/fold-chevron";
import { MeterBar } from "@/shared/ui/meter-bar";
import { SmoothCollapse } from "@/shared/ui/smooth-collapse";
import { StatGrid } from "@/shared/ui/stat-grid";
import { ChartInsight, ChartLegend, TrendPlot } from "@/shared/ui/trend-plot";

export function ReviewSection({
  title,
  hint,
  summary,
  value,
  children,
}: {
  title: string;
  hint?: string;
  summary?: string | null;
  value?: string | null;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <section className="card-surface animate-rise px-4 py-4">
      <button
        type="button"
        className="flex w-full items-start gap-3 text-left"
        aria-expanded={open}
        onClick={() => {
          haptic("tick");
          setOpen((current) => !current);
        }}
      >
        <span className="min-w-0 flex-1 pt-0.5">
          <span className="flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
            {value ? (
              <span className="font-num shrink-0 text-base font-bold">
                {value}
              </span>
            ) : null}
          </span>
          {hint ? (
            <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p>
          ) : null}
          {!open && summary ? (
            <p className="mt-1 text-sm leading-snug text-muted-foreground">
              {summary}
            </p>
          ) : null}
        </span>
        <FoldChevron open={open} />
      </button>
      <SmoothCollapse open={open}>
        <Stack>{children}</Stack>
      </SmoothCollapse>
    </section>
  );
}

function stackKey(child: ReactNode, index: number): string {
  if (isValidElement(child) && child.key != null) {
    return String(child.key);
  }
  return `block-${index}`;
}

function Stack({ children }: { children: ReactNode }) {
  const items = Children.toArray(children).filter((child) => child != null);
  if (items.length === 0) {
    return null;
  }

  return (
    <div className="mt-5 flex flex-col gap-6">
      {items.map((child, index) => (
        <div key={stackKey(child, index)}>{child}</div>
      ))}
    </div>
  );
}

export { StatGrid };

export function MeterLine({
  label,
  value,
  ratio,
  barClass,
}: {
  label: string;
  value: string;
  ratio: number | null;
  barClass: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <p className="font-medium">{label}</p>
        <p className="font-num text-muted-foreground">{value}</p>
      </div>
      {ratio != null ? <MeterBar ratio={ratio} barClass={barClass} /> : null}
    </div>
  );
}

export function BlockTitle({
  children,
  color,
}: {
  children: ReactNode;
  color?: string;
}) {
  return (
    <h3 className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
      {color ? (
        <span
          aria-hidden
          className="size-2 shrink-0 rounded-full"
          style={{ background: color }}
        />
      ) : null}
      {children}
    </h3>
  );
}

export function ShareBars({ foods }: { foods: FoodShare[] }) {
  const top = foods.filter((food) => food.protein > 0).slice(0, 6);
  const peak = top.reduce((max, food) => Math.max(max, food.protein), 1);
  if (top.length === 0) {
    return null;
  }

  return (
    <ul className="flex flex-col gap-3">
      {top.map((food) => (
        <li key={food.name} className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0">{food.name}</span>
            <span className="font-num shrink-0 text-muted-foreground">
              {formatG(food.protein)} г
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted/75">
            <div
              className="h-full rounded-full bg-[var(--macro-protein)]"
              style={{
                width: `${Math.max(4, Math.round((food.protein / peak) * 100))}%`,
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ReviewSeriesChart({
  points,
  color,
  fillId,
  label,
  unit,
  formatValue,
  forecastExtension,
  forecastInsight,
  showEma = false,
}: {
  points: Array<{ date: string; value: number }>;
  color: string;
  fillId: string;
  label: string;
  unit: string;
  formatValue: (value: number) => string;
  forecastExtension?: number[] | null;
  forecastInsight?: string | null;
  showEma?: boolean;
}) {
  if (points.length < 2) {
    return null;
  }

  const values = points.map((point) => point.value);
  const extension =
    forecastExtension && forecastExtension.length > 1
      ? forecastExtension.slice(1)
      : [];
  const layout =
    extension.length > 0
      ? chartLayoutForValues(values, extension, 320, 176, 16)
      : null;
  const shape =
    layout != null
      ? (() => {
          const series = chartSeries(values, layout);
          return series ? { ...layout, ...series } : null;
        })()
      : chartShape(values, 320, 176, 16);
  const overlay =
    layout != null && forecastExtension && forecastExtension.length > 1
      ? chartForecastOverlay(layout, values.length - 1, forecastExtension)
      : null;
  const last = points[points.length - 1];
  if (!shape || !last) {
    return null;
  }

  const emaValues = showEma && points.length >= 3 ? chartEma(points, 7) : null;
  const emaSeries = emaValues ? chartSeries(emaValues, shape) : null;
  const lastEma = emaValues?.[emaValues.length - 1] ?? null;

  const mean = chartMean(values);
  const span = chartSpan(values);
  const withUnit = (value: number) => `${formatValue(value)} ${unit}`;

  return (
    <div className="flex flex-col gap-2">
      <BlockTitle color={color}>{label}</BlockTitle>
      <ChartInsight>
        {chartInsight([
          span && span.first !== span.last
            ? `${withUnit(span.first)} → ${withUnit(span.last)}`
            : null,
          lastEma != null
            ? `тренд ${withUnit(lastEma)}`
            : mean != null
              ? `среднее ${withUnit(mean)}`
              : null,
          forecastInsight,
        ])}
      </ChartInsight>
      <TrendPlot
        layout={shape}
        series={shape}
        overlay={overlay ?? undefined}
        color={color}
        fillId={fillId}
        ariaLabel={label}
        maxLabel={withUnit(shape.dataMax)}
        minLabel={withUnit(shape.dataMin)}
        endLabel={formatIsoDate(last.date, "d MMM")}
        guideY={
          mean != null && shape.dataMax !== shape.dataMin
            ? chartY(mean, shape)
            : undefined
        }
        endValue={withUnit(last.value)}
        scrubPoints={points.map((point, index) => {
          const trend = emaValues?.[index];
          return {
            value: withUnit(point.value),
            sub:
              trend != null
                ? `${formatIsoDate(point.date, "d MMM")} · тренд ${formatValue(trend)}`
                : formatIsoDate(point.date, "d MMM"),
          };
        })}
      >
        {emaSeries ? (
          <path
            d={emaSeries.line}
            fill="none"
            stroke="var(--primary)"
            strokeWidth="2.4"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ) : null}
      </TrendPlot>
      {emaSeries ? (
        <ChartLegend
          items={[
            { label, color, swatch: "line" },
            { label: "Тренд (7 дн.)", color: "var(--primary)", swatch: "line" },
          ]}
        />
      ) : null}
    </div>
  );
}
