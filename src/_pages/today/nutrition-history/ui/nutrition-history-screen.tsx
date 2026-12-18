"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { reviewHref } from "@/entities/ai";
import {
  bodyWeightWindow,
  calendarToday,
  groupByMonth,
  HISTORY_RANGE_OPTIONS,
  historyNeedsOlder,
  parseDayHistoryPayload,
  useCursorHistory,
} from "@/entities/day";
import {
  chronological,
  type HistoryMetric,
  hasOlderThanRange,
  isNutritionRange,
  nutritionHits,
  proteinPerKgStats,
  splitAverages,
  windowDays,
} from "@/entities/nutrition";
import { REVIEW_LABEL, STRENGTH_LABEL } from "@/entities/workout";
import {
  NUTRITION_HISTORY_EMPTY,
  NUTRITION_HISTORY_EMPTY_HINT,
} from "@/shared/lib/core";
import { AppHeader } from "@/shared/ui/app-header";
import { Button } from "@/shared/ui/button";
import {
  BarbellDoodle,
  ChartDoodle,
  DumbbellDoodle,
  MealDayDoodle,
} from "@/shared/ui/doodles";
import { EmptyNote } from "@/shared/ui/empty-note";
import { NavRow } from "@/shared/ui/nav-row";
import { ScreenError, ScreenLoading } from "@/shared/ui/screen-status";
import { Segmented } from "@/shared/ui/segmented";
import { NutritionHistoryDayRow } from "./nutrition-history-day-row";
import { NutritionHistoryStats } from "./nutrition-history-stats";
import { NutritionTrendChart } from "./nutrition-trend-chart";

type RangeId = "14" | "30" | "90" | "180";

const METRIC_OPTIONS: Array<{ id: HistoryMetric; label: string }> = [
  { id: "protein", label: "Белок" },
  { id: "fat", label: "Жиры" },
  { id: "carbs", label: "Углеводы" },
  { id: "kcal", label: "Ккал" },
  { id: "weight", label: "Вес" },
];

export function NutritionHistoryScreen() {
  const today = calendarToday();
  const fromSettings = useSearchParams().get("from") === "settings";
  const { items, nextBefore, loading, loadingMore, error, load } =
    useCursorHistory("/api/days/history", parseDayHistoryPayload);
  const [range, setRange] = useState<RangeId>("14");
  const [metric, setMetric] = useState<HistoryMetric>("protein");

  const parsedRange = Number(range);
  const rangeDays = isNutritionRange(parsedRange) ? parsedRange : 14;
  const windowed = useMemo(
    () => windowDays(items, rangeDays, today),
    [items, rangeDays, today],
  );

  useEffect(() => {
    if (loading || loadingMore || !nextBefore) {
      return;
    }
    if (historyNeedsOlder(items.at(-1)?.date, nextBefore, today, rangeDays)) {
      void load(nextBefore);
    }
  }, [items, load, loading, loadingMore, nextBefore, rangeDays, today]);
  const averages = useMemo(() => splitAverages(windowed), [windowed]);
  const hits = useMemo(() => nutritionHits(windowed), [windowed]);
  const perKg = useMemo(() => proteinPerKgStats(windowed), [windowed]);
  const weight = useMemo(() => bodyWeightWindow(windowed), [windowed]);
  const chartDays = useMemo(() => chronological(windowed), [windowed]);
  const groups = useMemo(
    () => groupByMonth(items, (item) => item.date),
    [items],
  );
  const showStats = !loading && windowed.length > 0;
  const showRange = hasOlderThanRange(items, 14, today);

  return (
    <div className="flex flex-col gap-4">
      <AppHeader
        title="История еды"
        backHref={fromSettings ? "/settings" : "/today"}
      />

      <div className="screen-pad-x flex flex-col gap-5 pb-4">
        {loading ? <ScreenLoading /> : null}

        {!loading && error && items.length === 0 ? (
          <ScreenError message={error} onRetry={() => void load()} />
        ) : null}

        {!loading && !error && items.length === 0 ? (
          <EmptyNote
            icon={<MealDayDoodle className="size-6" />}
            title={NUTRITION_HISTORY_EMPTY}
            hint={NUTRITION_HISTORY_EMPTY_HINT}
          />
        ) : null}

        {showStats && showRange ? (
          <div className="animate-rise">
            <Segmented
              value={range}
              options={HISTORY_RANGE_OPTIONS}
              onChange={setRange}
            />
          </div>
        ) : null}

        {showStats ? (
          <NutritionHistoryStats
            days={rangeDays}
            count={windowed.length}
            rest={averages.rest}
            training={averages.training}
            hits={hits}
            perKg={perKg}
            weight={weight}
          />
        ) : null}

        {showStats && chartDays.length >= 2 ? (
          <section className="card-surface animate-rise flex flex-col gap-4 px-4 py-4">
            <Segmented
              value={metric}
              options={METRIC_OPTIONS}
              onChange={setMetric}
            />
            <NutritionTrendChart
              key={`${range}-${metric}`}
              days={chartDays}
              metric={metric}
            />
          </section>
        ) : null}

        {!loading && groups.length > 0 ? (
          <div className="animate-rise flex flex-col gap-6">
            {groups.map((group) => (
              <section key={group.key} className="flex flex-col gap-2">
                <h2 className="px-1 text-sm font-medium capitalize text-muted-foreground">
                  {group.label}
                </h2>
                <ul className="flex flex-col gap-2">
                  {group.items.map((item) => (
                    <li key={item.date}>
                      <NutritionHistoryDayRow
                        item={item}
                        fromSettings={fromSettings}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        ) : null}

        {nextBefore ? (
          <Button
            type="button"
            variant="ghost"
            className="h-12 text-base"
            disabled={loadingMore}
            onClick={() => void load(nextBefore)}
          >
            {loadingMore ? "Загрузка…" : "Ещё"}
          </Button>
        ) : null}

        {showStats ? (
          <section className="card-surface animate-rise divide-y divide-border/35 px-4 py-1.5">
            <NavRow
              href={reviewHref("food")}
              title={REVIEW_LABEL}
              hint="За 14, 30, 90 или 180 дней"
              icon={<ChartDoodle />}
            />
            <NavRow
              href="/workouts/history"
              title="История тренировок"
              hint="Какие были занятия"
              icon={<DumbbellDoodle />}
            />
            <NavRow
              href="/workouts/progress"
              title={STRENGTH_LABEL}
              hint="Как менялись за 90 или 180 дней"
              icon={<BarbellDoodle />}
            />
          </section>
        ) : null}
      </div>
    </div>
  );
}
