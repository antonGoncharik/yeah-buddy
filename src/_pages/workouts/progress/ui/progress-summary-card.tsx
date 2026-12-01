"use client";

import { formatIsoDate } from "@/entities/day";
import type { ExerciseProgress, StrengthProgress } from "@/entities/workout";
import {
  categoryAverages,
  EXERCISE_CATEGORY_LABELS,
  exercisesForProgressSummary,
  formatSignedPercent,
  formatTonnage,
  formatWeight,
  type ProgressHorizon,
  peakRecords,
  summarizeProgress,
  totalTonnage,
  weeklyTonnage,
} from "@/entities/workout";

import { cn } from "@/shared/lib/core";
import { StatGrid } from "@/shared/ui/stat-grid";
import { WeekTonnageChart } from "@/widgets/workout";
import { BodyTimeline } from "./body-timeline";
import { ProgressBodyWeightChart } from "./progress-body-weight-chart";
import type { ProgressFilter } from "./use-progress-screen";

export function ProgressSummaryCard({
  lifetime,
  tracked,
  filter,
  mixedCategories,
  horizon,
  from,
  to,
}: {
  lifetime: StrengthProgress;
  tracked: ExerciseProgress[];
  filter: ProgressFilter;
  mixedCategories: boolean;
  horizon: ProgressHorizon;
  from: string | null;
  to: string;
}) {
  const summaryTracked = exercisesForProgressSummary(
    tracked,
    filter,
    mixedCategories,
  );
  const summary = summarizeProgress(summaryTracked);
  const fromWork = tracked.some((item) => item.from_work);
  const summaryScope =
    mixedCategories && filter !== "all"
      ? filter === "base"
        ? EXERCISE_CATEGORY_LABELS.base
        : EXERCISE_CATEGORY_LABELS.isolation
      : null;
  const showRelative =
    summary.avg_relative_percent != null &&
    summary.avg_percent != null &&
    Math.abs(summary.avg_relative_percent - summary.avg_percent) >= 2;
  const records = peakRecords(lifetime.exercises, from, to).slice(0, 6);
  const weeks = weeklyTonnage(lifetime.exercises, from, to);
  const tonnage = totalTonnage(weeks);

  const rangeLabel =
    from != null
      ? `${formatIsoDate(from, "d MMM")} – ${formatIsoDate(to, "d MMM")}`
      : null;

  return (
    <section className="card-surface animate-rise flex flex-col gap-5 px-4 py-4">
      <div className="flex flex-col gap-3.5">
        <p className="text-xs font-medium tracking-tight text-muted-foreground">
          {horizon === "all" ? "С первой записи" : `За ${horizon} дней`}
          {rangeLabel ? (
            <span className="font-normal"> · {rangeLabel}</span>
          ) : null}
          {summaryScope ? ` · ${summaryScope}` : ""}
        </p>
        <StatGrid
          size="lg"
          items={[
            {
              label: "Штанга",
              value:
                summary.avg_percent == null
                  ? "—"
                  : formatSignedPercent(summary.avg_percent),
              quiet: summary.avg_percent == null,
            },
            {
              label: "Выросли",
              value: `${summary.grown_count} из ${summaryTracked.length}`,
            },
            showRelative && summary.avg_relative_percent != null
              ? {
                  label: "К весу тела",
                  value: formatSignedPercent(summary.avg_relative_percent),
                }
              : { label: "К весу тела", value: "" },
          ]}
        />
        {summary.avg_percent == null ? (
          <p className="text-sm text-muted-foreground">
            {fromWork
              ? "Рост появится после следующей записи."
              : "Рост появится после зала."}
          </p>
        ) : null}
      </div>

      {!summaryScope ? (
        <ProgressSummaryCategoryBars exercises={summaryTracked} />
      ) : null}

      <BodyTimeline />

      {horizon === "all" ? (
        <ProgressBodyWeightChart
          weights={lifetime.weights}
          from={from}
          to={to}
        />
      ) : null}

      {tonnage > 0 ? (
        <div className="surface-inset flex flex-col gap-3 px-3.5 py-3.5">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-xs font-medium tracking-tight text-muted-foreground">
              Тоннаж
            </h3>
            <p className="font-num text-base font-bold">
              {formatTonnage(tonnage)}{" "}
              <span className="font-sans text-xs font-medium text-muted-foreground">
                кг
              </span>
            </p>
          </div>
          {weeks.length >= 2 ? (
            <WeekTonnageChart weeks={weeks} heading={false} />
          ) : null}
        </div>
      ) : null}

      {records.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <h3 className="text-xs font-medium tracking-tight text-muted-foreground">
            Рекорды
          </h3>
          <ul className="flex flex-col divide-y divide-border/35">
            {records.map((row) => (
              <li
                key={`${row.exercise_id}:${row.date}:${row.weight}`}
                className="flex items-baseline justify-between gap-3 py-2"
              >
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{row.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {formatIsoDate(row.date, "d MMM")}
                  </span>
                </span>
                <span className="font-num shrink-0 text-sm font-medium">
                  {formatWeight(row.previous)} → {formatWeight(row.weight)}{" "}
                  <span className="font-sans text-xs text-muted-foreground">
                    кг
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

function ProgressSummaryCategoryBars({
  exercises,
}: {
  exercises: ExerciseProgress[];
}) {
  const rows = categoryAverages(exercises);
  if (rows.length < 2) {
    return null;
  }

  const peak = rows.reduce(
    (max, row) => Math.max(max, Math.abs(row.avg_percent)),
    1,
  );

  return (
    <ul className="flex flex-col gap-3">
      {rows.map((row) => (
        <li key={row.id} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span>{EXERCISE_CATEGORY_LABELS[row.id]}</span>
            <span
              className={cn(
                "font-num rounded-full px-2.5 py-0.5 text-xs font-semibold",
                row.avg_percent > 0
                  ? "bg-primary/15 text-primary"
                  : row.avg_percent < 0
                    ? "bg-destructive/12 text-destructive"
                    : "bg-muted text-muted-foreground",
              )}
            >
              {formatSignedPercent(row.avg_percent)}
            </span>
          </div>
          {row.avg_percent !== 0 ? (
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className={
                  row.avg_percent >= 0
                    ? "h-full rounded-full bg-primary"
                    : "h-full rounded-full bg-destructive/70"
                }
                style={{
                  width: `${Math.max(6, Math.round((Math.abs(row.avg_percent) / peak) * 100))}%`,
                }}
              />
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
