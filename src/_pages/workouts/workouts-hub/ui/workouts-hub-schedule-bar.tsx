"use client";

import { CalendarDays, Check, Dumbbell } from "lucide-react";
import { useState } from "react";
import { shiftIsoDate } from "@/entities/day";
import type {
  ProjectedScheduleDay,
  WorkoutTemplateDetail,
} from "@/entities/workout";
import {
  buildDateRange,
  formatWeekdaysSummary,
  WEEKDAY_SHORT_LABELS,
} from "@/entities/workout";
import { weekStartMonday } from "@/shared/lib/calendar";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { WorkoutScheduleSheet } from "./workout-schedule-sheet";

export function WorkoutsHubScheduleBar({
  today,
  trainingWeekdays,
  scheduleDays,
  activeTemplates,
  onUpdated,
}: {
  today: string;
  trainingWeekdays: number[];
  scheduleDays: ProjectedScheduleDay[];
  activeTemplates: WorkoutTemplateDetail[];
  onUpdated: () => Promise<void>;
}) {
  const [sheetDate, setSheetDate] = useState<string | null>(null);

  const monday = weekStartMonday(today);
  const weekDates = buildDateRange(monday, shiftIsoDate(monday, 6));
  const byDate = new Map(scheduleDays.map((day) => [day.date, day]));
  return (
    <>
      <section className="card-surface flex flex-col gap-2.5 px-3.5 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              План недели · {formatWeekdaysSummary(trainingWeekdays)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              haptic("tap");
              setSheetDate(today);
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/16 active:scale-95"
          >
            <CalendarDays className="size-3.5" aria-hidden />
            Календарь
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1">
          {weekDates.map((date, idx) => {
            const info = byDate.get(date) ?? null;
            const isToday = date === today;
            const isPast = date < today;
            const completed = info?.sessionStatus === "completed";
            const plannedSession = info?.sessionStatus === "planned";
            const scheduled = info?.isTraining === true && !completed;
            const label = WEEKDAY_SHORT_LABELS[idx] ?? "";

            return (
              <button
                key={date}
                type="button"
                onClick={() => {
                  haptic("tap");
                  setSheetDate(date);
                }}
                className={cn(
                  "flex min-h-15 flex-col items-center justify-between rounded-2xl px-1 py-1.5 text-center transition-all duration-150 active:scale-95",
                  isToday
                    ? "bg-primary/14 ring-1.5 ring-primary/45"
                    : scheduled
                      ? "bg-muted/65 hover:bg-muted"
                      : "hover:bg-muted/45",
                  isPast && !completed ? "opacity-55" : null,
                )}
              >
                <span
                  className={cn(
                    "text-[10px] font-semibold uppercase",
                    isToday ? "text-primary" : "text-muted-foreground",
                  )}
                >
                  {label}
                </span>
                <span
                  className={cn(
                    "font-num text-sm font-bold",
                    isToday ? "text-primary" : "text-foreground",
                  )}
                >
                  {Number(date.slice(8))}
                </span>
                <span className="flex h-4 w-full items-center justify-center px-0.5">
                  {completed ? (
                    <span className="flex size-4 items-center justify-center rounded-full bg-emerald-500/18 text-emerald-700 dark:text-emerald-400">
                      <Check className="size-2.5 stroke-[2.8]" />
                    </span>
                  ) : scheduled || plannedSession ? (
                    <Dumbbell className="size-3.5 text-primary" aria-hidden />
                  ) : (
                    <span className="size-1 rounded-full bg-border" />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {sheetDate ? (
        <WorkoutScheduleSheet
          today={today}
          initialDate={sheetDate}
          initialWeekdays={trainingWeekdays}
          initialDays={scheduleDays}
          activeTemplates={activeTemplates}
          onUpdated={onUpdated}
          onCancel={() => setSheetDate(null)}
        />
      ) : null}
    </>
  );
}
