"use client";

import { memo, useState } from "react";
import type { ExerciseProgress, WorkoutKind } from "@/entities/workout";
import {
  formatSeconds,
  formatSignedPercent,
  formatSignedWeight,
  formatWeight,
  hasE1rmSeries,
  hasRelativeSeries,
  hasSecondsSeries,
  hasTonnageSeries,
  lastProgressKind,
  measureProgress,
  type ProgressMetric,
  pointsForKind,
  progressKinds,
  WORKOUT_KIND_LABELS,
} from "@/entities/workout";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { FoldChevron } from "@/shared/ui/fold-chevron";
import { Segmented } from "@/shared/ui/segmented";
import { SmoothCollapse } from "@/shared/ui/smooth-collapse";
import { ProgressChart } from "./progress-chart";
import { ProgressSparkline } from "./progress-sparkline";

export const ProgressExerciseCard = memo(function ProgressExerciseCard({
  item,
  open,
  onToggle,
  record = false,
}: {
  item: ExerciseProgress;
  open: boolean;
  onToggle: (exerciseId: string) => void;
  record?: boolean;
}) {
  const kinds = progressKinds(item.points);
  const [kind, setKind] = useState<WorkoutKind | null>(() =>
    lastProgressKind(item.points),
  );
  const series = pointsForKind(item.points, kind);
  const stats = measureProgress(series);
  const secondsOk = hasSecondsSeries(series);
  const relativeOk = hasRelativeSeries(series);
  const tonnageOk = hasTonnageSeries(series);
  const e1rmOk = hasE1rmSeries(series);
  const [metric, setMetric] = useState<ProgressMetric>(() =>
    hasSecondsSeries(series) ? "seconds" : "weight",
  );
  const lastSeconds = series.at(-1)?.seconds ?? null;
  const metricOptions = [
    { id: "weight" as const, label: "Вес" },
    ...(e1rmOk ? [{ id: "e1rm" as const, label: "Оценка" }] : []),
    ...(tonnageOk ? [{ id: "tonnage" as const, label: "Тоннаж" }] : []),
    ...(secondsOk ? [{ id: "seconds" as const, label: "Время" }] : []),
    ...(relativeOk ? [{ id: "relative" as const, label: "К телу" }] : []),
  ];
  const shownMetric =
    metric === "seconds" && !secondsOk
      ? "weight"
      : metric === "relative" && !relativeOk
        ? "weight"
        : metric === "tonnage" && !tonnageOk
          ? "weight"
          : metric === "e1rm" && !e1rmOk
            ? "weight"
            : metric;

  return (
    <article className="card-surface px-4 py-3.5">
      <button
        type="button"
        className="flex w-full items-start gap-3 text-left"
        onClick={() => {
          haptic("tick");
          onToggle(item.exercise_id);
        }}
        aria-expanded={open}
      >
        <span className="min-w-0 flex-1 pt-0.5">
          <span className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate text-base font-semibold tracking-tight">
              {item.name}
            </span>
            <ClosedMark stats={stats} />
          </span>
          <p className="font-num mt-1 text-xs font-medium text-muted-foreground">
            {closedDetail(stats, lastSeconds)}
          </p>
          {record ? (
            <span className="mt-1.5 inline-flex rounded-full bg-primary/14 px-2 py-0.5 text-xs font-semibold text-primary">
              рекорд
            </span>
          ) : null}
        </span>
        {open ? null : <ProgressSparkline points={series} className="mt-1" />}
        <FoldChevron open={open} />
      </button>
      <SmoothCollapse open={open}>
        <div className="pt-4 flex flex-col gap-3.5">
          {kinds.length > 1 ? (
            <Segmented
              value={kind ?? kinds[0] ?? "dynamic"}
              options={kinds.map((id) => ({
                id,
                label: WORKOUT_KIND_LABELS[id],
              }))}
              onChange={(next) => {
                const nextSeries = pointsForKind(item.points, next);
                setKind(next);
                setMetric(hasSecondsSeries(nextSeries) ? "seconds" : "weight");
              }}
            />
          ) : null}
          {metricOptions.length > 1 ? (
            <Segmented
              value={shownMetric}
              options={metricOptions}
              onChange={setMetric}
            />
          ) : null}
          <ProgressChart points={series} metric={shownMetric} />
        </div>
      </SmoothCollapse>
    </article>
  );
});

const RELATIVE_GAP = 2;

function closedValue(weight: number | null, seconds: number | null): string {
  if (weight != null) {
    return `${formatWeight(weight)} кг`;
  }
  if (seconds != null) {
    return `${formatSeconds(seconds)} с`;
  }
  return "Нет записи";
}

function ClosedMark({ stats }: { stats: ReturnType<typeof measureProgress> }) {
  const percent = headlinePercent(stats);
  if (percent == null || percent === 0) {
    return null;
  }

  return (
    <span
      className={cn(
        "font-num shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold",
        percent > 0
          ? "bg-primary/15 text-primary"
          : "bg-destructive/12 text-destructive",
      )}
    >
      {formatSignedPercent(percent)}
    </span>
  );
}

function closedDetail(
  stats: ReturnType<typeof measureProgress>,
  seconds: number | null,
): string {
  const current = closedValue(stats.current_weight, seconds);
  const showPercent = stats.percent != null && Math.abs(stats.percent) >= 0.5;
  const barMoved = stats.delta != null && stats.delta !== 0;
  const parts = [current];
  if (barMoved && stats.delta != null && stats.percent != null) {
    parts.push(`${formatSignedWeight(stats.delta)} кг`);
    if (
      stats.relative_percent != null &&
      Math.abs(stats.relative_percent - stats.percent) >= RELATIVE_GAP
    ) {
      parts.push(`к телу ${formatSignedPercent(stats.relative_percent)}`);
    }
  } else if (showPercent && stats.percent != null) {
    parts.push(formatSignedPercent(stats.percent));
  } else if (stats.tonnage_percent != null && stats.tonnage_percent !== 0) {
    parts.push("тоннаж");
  }
  return parts.join(" · ");
}

function headlinePercent(
  stats: ReturnType<typeof measureProgress>,
): number | null {
  if (stats.percent != null && Math.abs(stats.percent) >= 0.5) {
    return stats.percent;
  }
  if (stats.tonnage_percent != null && stats.tonnage_percent !== 0) {
    return stats.tonnage_percent;
  }
  return null;
}
