"use client";

import { useState } from "react";
import { formatIsoDate } from "@/entities/day";
import type { WeekTonnage } from "@/entities/workout";
import { formatSignedWeight, formatTonnage } from "@/entities/workout";
import { chartInsight, chartMean } from "@/shared/lib/chart";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { ChartInsight, ChartLegend } from "@/shared/ui/trend-plot";

function tonnageKg(value: number): string {
  return `${formatTonnage(value)} кг`;
}

export function WeekTonnageChart({
  weeks,
  periodTotal,
  heading = true,
}: {
  weeks: WeekTonnage[];
  periodTotal?: number;
  heading?: boolean;
}) {
  const [selectedStart, setSelectedStart] = useState<string | null>(null);
  const shown = weeks.slice(-8);
  const first = shown[0];
  const last = shown[shown.length - 1];
  const previous = shown[shown.length - 2];
  const values = shown.map((week) => week.tonnage);
  const peak = Math.max(...values, 1);
  const peakWeeks = new Set(
    shown.filter((week) => week.tonnage === peak).map((week) => week.start),
  );
  const mean = chartMean(values);
  if (!first || !last || shown.length < 2) {
    return null;
  }

  const selectedIndex =
    selectedStart != null
      ? shown.findIndex((week) => week.start === selectedStart)
      : -1;
  const selectedWeek = selectedIndex >= 0 ? shown[selectedIndex] : null;
  const prevToSelected = selectedIndex > 0 ? shown[selectedIndex - 1] : null;

  const versusPrevious =
    previous == null || last.tonnage === previous.tonnage
      ? null
      : `${formatSignedWeight(last.tonnage - previous.tonnage)} кг к прошлой неделе`;

  const periodSpan =
    first.start !== last.start
      ? `${tonnageKg(first.tonnage)} → ${tonnageKg(last.tonnage)}`
      : null;

  return (
    <section
      className="flex flex-col gap-2.5"
      aria-labelledby="week-tonnage-heading"
    >
      {heading ? (
        <div>
          <h3
            id="week-tonnage-heading"
            className="text-sm font-medium text-foreground"
          >
            Тоннаж по неделям
          </h3>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            Сумма «вес × повторы» по рабочим подходам за каждую неделю. Это
            объём, не килограммы одного подхода.
          </p>
          {periodTotal != null && periodTotal > 0 ? (
            <p className="mt-1.5 text-sm tabular-nums text-muted-foreground">
              За период всего{" "}
              <span className="font-num font-semibold text-foreground">
                {tonnageKg(periodTotal)}
              </span>
            </p>
          ) : null}
        </div>
      ) : (
        <h3 id="week-tonnage-heading" className="sr-only">
          Тоннаж по неделям
        </h3>
      )}
      {selectedWeek ? (
        <div
          aria-live="polite"
          className="surface-inset flex flex-wrap items-baseline justify-between gap-2 px-3 py-2 text-xs"
        >
          <span className="font-medium text-muted-foreground">
            Неделя с {formatIsoDate(selectedWeek.start, "d MMM")}
          </span>
          <span className="font-num font-bold text-foreground">
            {tonnageKg(selectedWeek.tonnage)}
            {prevToSelected &&
            selectedWeek.tonnage !== prevToSelected.tonnage ? (
              <span className="ml-1.5 font-normal text-muted-foreground">
                (
                {formatSignedWeight(
                  selectedWeek.tonnage - prevToSelected.tonnage,
                )}{" "}
                кг)
              </span>
            ) : null}
          </span>
        </div>
      ) : (
        <ChartInsight>
          {chartInsight([
            `Последняя неделя ${tonnageKg(last.tonnage)}`,
            periodSpan ? `на графике ${periodSpan}` : null,
            mean != null && shown.length >= 3
              ? `средняя ${tonnageKg(mean)}/нед`
              : null,
            versusPrevious,
          ])}
        </ChartInsight>
      )}
      <ul
        className="flex items-end gap-1.5"
        aria-label={`Тоннаж по неделям, последняя ${tonnageKg(last.tonnage)}`}
      >
        {shown.map((week, index) => {
          const current = index === shown.length - 1;
          const active =
            selectedWeek != null ? week.start === selectedWeek.start : current;
          const isPeak = peakWeeks.has(week.start);
          const labeled = active || (selectedWeek == null && isPeak);
          const height = Math.max(12, Math.round((week.tonnage / peak) * 100));
          return (
            <li key={week.start} className="min-w-0 flex-1">
              <button
                type="button"
                aria-pressed={selectedWeek?.start === week.start}
                className="flex w-full flex-col items-stretch gap-1 text-left transition-transform duration-150 active:scale-[0.97] motion-reduce:transition-none"
                title={`Неделя с ${formatIsoDate(week.start, "d MMM")} · ${tonnageKg(week.tonnage)}`}
                onClick={() => {
                  haptic("tick");
                  setSelectedStart((prev) =>
                    prev === week.start ? null : week.start,
                  );
                }}
              >
                <span
                  aria-hidden={!labeled}
                  className={cn(
                    "font-num h-3.5 text-center text-[10px] leading-none",
                    active
                      ? "font-bold text-foreground"
                      : isPeak
                        ? "font-medium text-muted-foreground"
                        : "invisible",
                  )}
                >
                  {formatTonnage(week.tonnage)}
                </span>
                <div
                  className={cn(
                    "flex h-28 items-end overflow-hidden rounded-2xl bg-muted/45 p-0.5 ring-1 ring-inset transition-colors",
                    active ? "ring-primary/35" : "ring-foreground/[0.04]",
                  )}
                >
                  <div
                    className={cn(
                      "w-full rounded-[13px] transition-opacity motion-safe:animate-rise",
                      active ? "bg-primary" : "bg-primary/35",
                    )}
                    style={{
                      height: `${height}%`,
                      animationDelay: `${index * 45}ms`,
                      backgroundImage: active
                        ? "linear-gradient(to top, color-mix(in oklab, var(--primary) 72%, transparent), var(--primary))"
                        : "linear-gradient(to top, color-mix(in oklab, var(--primary) 12%, transparent), color-mix(in oklab, var(--primary) 42%, transparent))",
                    }}
                  />
                </div>
                <span
                  className={cn(
                    "truncate text-center text-[10px] leading-tight",
                    active
                      ? "font-semibold text-foreground"
                      : "text-muted-foreground",
                  )}
                >
                  {formatIsoDate(week.start, "d MMM")}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <ChartLegend
        items={[
          { label: "Прошлые недели", swatch: "bar" },
          { label: "Последняя неделя", color: "var(--primary)", swatch: "bar" },
        ]}
      />
    </section>
  );
}
