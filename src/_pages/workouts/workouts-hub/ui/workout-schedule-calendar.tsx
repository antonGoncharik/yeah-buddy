"use client";

import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
} from "lucide-react";
import type { Dispatch, SetStateAction } from "react";
import {
  formatIsoDate,
  formatYearMonth,
  nextIsoDate,
  WEEKDAY_LABELS,
} from "@/entities/day";
import type {
  ProjectedScheduleDay,
  WorkoutTemplateDetail,
} from "@/entities/workout";
import { cn, useHorizontalSwipe } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";

type ScheduleCell = {
  date: string;
  inMonth: boolean;
  disabled: boolean;
};

export function WorkoutScheduleCalendar({
  today,
  month,
  cells,
  canNext,
  daysByDate,
  selectedDate,
  selectedDay,
  saving,
  isEditableDate,
  isSelectedPast,
  activeTemplates,
  onSelectDate,
  onShiftMonth,
  onMarkTraining,
  onMarkRest,
  onApply,
}: {
  today: string;
  month: string;
  cells: readonly ScheduleCell[];
  canNext: boolean;
  daysByDate: Record<string, ProjectedScheduleDay>;
  selectedDate: string;
  selectedDay: ProjectedScheduleDay | null;
  saving: boolean;
  isEditableDate: boolean;
  isSelectedPast: boolean;
  activeTemplates: WorkoutTemplateDetail[];
  onSelectDate: Dispatch<SetStateAction<string>>;
  onShiftMonth: (delta: -1 | 1) => void;
  onMarkTraining: () => void;
  onMarkRest: () => void;
  onApply: (body: Record<string, unknown>) => void;
}) {
  const calendarSwipe = useHorizontalSwipe({
    onSwipeLeft: () => {
      if (canNext) {
        haptic("tick");
        onShiftMonth(1);
      }
    },
    onSwipeRight: () => {
      haptic("tick");
      onShiftMonth(-1);
    },
  });

  return (
    <>
      <div className="flex flex-col gap-1" {...calendarSwipe}>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="flex size-8 items-center justify-center rounded-xl text-foreground hover:bg-muted active:scale-95"
            aria-label="Предыдущий месяц"
            onClick={() => {
              haptic("tick");
              onShiftMonth(-1);
            }}
          >
            <ChevronLeft className="size-4.5" />
          </button>
          <p className="min-w-0 flex-1 truncate text-center text-sm font-semibold capitalize">
            {formatYearMonth(month)}
          </p>
          <button
            type="button"
            disabled={!canNext}
            className="flex size-8 items-center justify-center rounded-xl text-foreground hover:bg-muted active:scale-95 disabled:opacity-30"
            aria-label="Следующий месяц"
            onClick={() => {
              if (!canNext) {
                return;
              }
              haptic("tick");
              onShiftMonth(1);
            }}
          >
            <ChevronRight className="size-4.5" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-y-0.5">
          {WEEKDAY_LABELS.map((label) => (
            <span
              key={label}
              className="text-center text-[11px] font-medium text-muted-foreground"
            >
              {label}
            </span>
          ))}
          {cells.map((cell) => {
            const info = daysByDate[cell.date];
            const isSelected = cell.date === selectedDate;
            const isToday = cell.date === today;
            const isPast = cell.date < today;
            const completed = info?.sessionStatus === "completed";
            const scheduled = info?.isTraining === true && !completed;

            return (
              <button
                key={cell.date}
                type="button"
                disabled={cell.disabled}
                onClick={() => {
                  haptic("tap");
                  onSelectDate(cell.date);
                }}
                className={cn(
                  "font-num relative flex h-9 flex-col items-center justify-center rounded-xl text-xs font-medium transition-all duration-150 active:scale-95 disabled:opacity-35",
                  cell.inMonth ? "text-foreground" : "text-muted-foreground",
                  isPast && !isSelected && !completed ? "opacity-55" : null,
                  isSelected
                    ? "bg-primary font-bold text-primary-foreground shadow-2xs"
                    : scheduled
                      ? "bg-primary/10 text-primary hover:bg-primary/16"
                      : "hover:bg-muted/70",
                  isToday && !isSelected ? "ring-1.5 ring-primary/45" : null,
                )}
              >
                <span className="leading-none">
                  {Number(cell.date.slice(8))}
                </span>
                <span className="mt-0.5 flex h-2.5 items-center justify-center">
                  {completed ? (
                    <Check
                      className={cn(
                        "size-2.5",
                        isSelected
                          ? "text-primary-foreground"
                          : "text-emerald-600 dark:text-emerald-400",
                      )}
                    />
                  ) : scheduled ? (
                    <Dumbbell
                      className={cn(
                        "size-2.5",
                        isSelected ? "text-primary-foreground" : "text-primary",
                      )}
                    />
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="surface-inset flex flex-col gap-1.5 px-2.5 py-2">
        <div className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-1.5 text-xs font-semibold">
            <CalendarDays className="size-3.5 shrink-0 text-primary" />
            <span className="truncate">
              {selectedDate === today
                ? "Сегодня"
                : formatIsoDate(selectedDate, "d MMMM, EEE")}
            </span>
          </span>
          <div className="flex shrink-0 items-center gap-1.5">
            {selectedDay?.sessionStatus === "completed" ? (
              <span className="max-w-36 truncate text-xs font-medium text-emerald-700 dark:text-emerald-400">
                {selectedDay.templateName
                  ? `Выполнено: ${selectedDay.templateName}`
                  : "Тренировка выполнена"}
              </span>
            ) : selectedDay?.sessionStatus === "planned" ? (
              <span className="max-w-36 truncate text-xs font-medium text-primary">
                {selectedDay.templateName
                  ? `Идёт: ${selectedDay.templateName}`
                  : "Тренировка в процессе"}
              </span>
            ) : selectedDay?.isTraining ? (
              <span className="max-w-32 truncate text-xs font-medium text-primary">
                {selectedDay.templateName ?? "Зал"}
              </span>
            ) : (
              <span className="text-xs text-muted-foreground">Отдых</span>
            )}
            {isEditableDate &&
            selectedDate === today &&
            selectedDay?.isTraining ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  const tomorrow = nextIsoDate(today);
                  onApply({
                    action: "postpone",
                    from_date: today,
                    to_date: tomorrow,
                    template_id: selectedDay.pinnedTemplateId ?? null,
                  });
                  onSelectDate(tomorrow);
                }}
                className="rounded-lg border border-border/70 bg-card px-2 py-0.5 text-[11px] font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
              >
                На завтра →
              </button>
            ) : null}
          </div>
        </div>

        {isEditableDate ? (
          <>
            <div className="grid grid-cols-2 gap-1.5">
              <Button
                type="button"
                size="sm"
                className="h-8 text-xs"
                variant={
                  selectedDay?.isTraining === true ? "default" : "outline"
                }
                disabled={saving}
                onClick={onMarkTraining}
              >
                Зал
              </Button>
              <Button
                type="button"
                size="sm"
                className="h-8 text-xs"
                variant={
                  selectedDay?.isTraining !== true ? "default" : "outline"
                }
                disabled={saving}
                onClick={onMarkRest}
              >
                Отдых
              </Button>
            </div>

            {selectedDay?.isTraining && activeTemplates.length > 1 ? (
              <div className="flex flex-wrap items-center gap-1">
                <span className="mr-0.5 text-[11px] text-muted-foreground">
                  Шаблон:
                </span>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    onApply({
                      action: "set_day",
                      date: selectedDate,
                      state: "training",
                      template_id: null,
                    })
                  }
                  className={cn(
                    "rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors",
                    selectedDay.pinnedTemplateId == null
                      ? "border-primary/40 bg-primary/12 text-primary"
                      : "border-border/60 bg-card/70 text-muted-foreground",
                  )}
                >
                  По очереди
                </button>
                {activeTemplates.map((tpl) => {
                  const pinned = selectedDay.pinnedTemplateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        onApply({
                          action: "set_day",
                          date: selectedDate,
                          state: "training",
                          template_id: tpl.id,
                        })
                      }
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors",
                        pinned
                          ? "border-primary/40 bg-primary/12 text-primary"
                          : "border-border/60 bg-card/70 text-muted-foreground",
                      )}
                    >
                      {tpl.name}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </>
        ) : (
          <p className="text-[11px] leading-snug text-muted-foreground">
            {isSelectedPast
              ? "Прошлые дни только для просмотра. Выбери будущий день, чтобы запланировать зал или отдых."
              : "На этот день уже есть тренировка. Выбери другой день, чтобы поставить зал или отдых."}
          </p>
        )}
      </div>
    </>
  );
}
