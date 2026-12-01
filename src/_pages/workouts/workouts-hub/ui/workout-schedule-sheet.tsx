"use client";

import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  canShiftYearMonthForward,
  clampYearMonth,
  formatIsoDate,
  formatYearMonth,
  monthGrid,
  nextIsoDate,
  shiftIsoDate,
  shiftYearMonth,
  WEEKDAY_LABELS,
  yearMonthFromIso,
} from "@/entities/day";
import type {
  ProjectedScheduleDay,
  WorkoutTemplateDetail,
} from "@/entities/workout";
import {
  normalizeTrainingWeekdays,
  readScheduleDays,
  readTrainingWeekdays,
  WEEKDAY_SHORT_LABELS,
  WORKOUT_RHYTHM_PRESETS,
} from "@/entities/workout";
import { mutateJson, putJson, writeJson } from "@/shared/api";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";
import { SheetFrame } from "@/shared/ui/sheet-frame";

const SCHEDULE_LOOKAHEAD_DAYS = 60;

export function WorkoutScheduleSheet({
  today,
  initialDate,
  initialWeekdays,
  initialDays,
  activeTemplates,
  onUpdated,
  onCancel,
}: {
  today: string;
  initialDate: string;
  initialWeekdays: number[];
  initialDays: ProjectedScheduleDay[];
  activeTemplates: WorkoutTemplateDetail[];
  onUpdated: () => Promise<void>;
  onCancel: () => void;
}) {
  const maxDate = shiftIsoDate(today, SCHEDULE_LOOKAHEAD_DAYS);
  const [selectedDate, setSelectedDate] = useState(
    initialDate >= today ? initialDate : today,
  );
  const [month, setMonth] = useState(() =>
    clampYearMonth(yearMonthFromIso(selectedDate), today, maxDate),
  );
  const [weekdays, setWeekdays] = useState<number[]>(() =>
    normalizeTrainingWeekdays(initialWeekdays),
  );
  const [daysByDate, setDaysByDate] = useState<
    Record<string, ProjectedScheduleDay>
  >(() => {
    const map: Record<string, ProjectedScheduleDay> = {};
    for (const day of initialDays) {
      map[day.date] = day;
    }
    return map;
  });
  const [saving, setSaving] = useState(false);

  const cells = monthGrid(month, today, maxDate);
  const firstCell = cells[0]?.date;
  const lastCell = cells.at(-1)?.date;
  const canNext = canShiftYearMonthForward(month, today, maxDate);

  const loadMonth = useCallback(async () => {
    if (!firstCell || !lastCell) {
      return;
    }
    const url = `/api/workout-schedule?start=${encodeURIComponent(firstCell)}&end=${encodeURIComponent(lastCell)}`;
    try {
      const data = await mutateJson(url);
      writeJson(url, data);
      const parsedDays = readScheduleDays(data);
      const parsedWeekdays = readTrainingWeekdays(data);
      setWeekdays(parsedWeekdays);
      setDaysByDate((prev) => {
        const next = { ...prev };
        for (const item of parsedDays) {
          next[item.date] = item;
        }
        return next;
      });
    } catch {
      // Keep optimistic / initial days if offline
    }
  }, [firstCell, lastCell]);

  useEffect(() => {
    void loadMonth();
  }, [loadMonth]);

  async function applyMutation(body: Record<string, unknown>) {
    if (saving) {
      return;
    }
    setSaving(true);
    try {
      const response = await putJson("/api/workout-schedule", body);
      const parsedDays = readScheduleDays(response);
      const parsedWeekdays = readTrainingWeekdays(response);
      setWeekdays(parsedWeekdays);
      setDaysByDate((prev) => {
        const next = { ...prev };
        for (const item of parsedDays) {
          next[item.date] = item;
        }
        return next;
      });
      await Promise.all([loadMonth(), onUpdated()]);
      haptic("success");
    } catch {
      haptic("error");
    } finally {
      setSaving(false);
    }
  }

  function toggleWeekday(isoDay: number) {
    haptic("tick");
    const exists = weekdays.includes(isoDay);
    const next = exists
      ? weekdays.filter((item) => item !== isoDay)
      : normalizeTrainingWeekdays([...weekdays, isoDay]);
    setWeekdays(next);
    void applyMutation({ action: "set_weekdays", training_weekdays: next });
  }

  function applyPreset(presetDays: readonly number[]) {
    haptic("tap");
    const next = normalizeTrainingWeekdays(presetDays);
    setWeekdays(next);
    void applyMutation({ action: "set_weekdays", training_weekdays: next });
  }

  const selectedDay = daysByDate[selectedDate] ?? null;
  const isEditableDate =
    selectedDate >= today &&
    selectedDay?.sessionStatus !== "completed" &&
    selectedDay?.sessionStatus !== "planned";
  const hasOverride =
    selectedDay?.source === "override_training" ||
    selectedDay?.source === "override_rest";

  return (
    <SheetFrame title="Расписание тренировок" onCancel={onCancel}>
      <div className="flex flex-col gap-4">
        {/* 1. Weekly Rhythm */}
        <div className="surface-inset flex flex-col gap-2.5 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Постоянные дни недели
            </span>
            <span className="text-xs text-muted-foreground">
              Очередь идёт по кругу
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1">
            {WEEKDAY_SHORT_LABELS.map((label, idx) => {
              const isoDay = idx + 1;
              const active = weekdays.includes(isoDay);
              return (
                <button
                  key={label}
                  type="button"
                  disabled={saving}
                  onClick={() => toggleWeekday(isoDay)}
                  className={cn(
                    "flex h-10 items-center justify-center rounded-xl text-sm font-semibold transition-all duration-150 active:scale-95",
                    active
                      ? "bg-primary text-primary-foreground shadow-2xs"
                      : "bg-card/80 text-foreground hover:bg-muted",
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {WORKOUT_RHYTHM_PRESETS.map((preset) => {
              const matches =
                preset.weekdays.length === weekdays.length &&
                preset.weekdays.every((d, i) => weekdays[i] === d);
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={saving}
                  onClick={() => applyPreset(preset.weekdays)}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                    matches
                      ? "border-primary/40 bg-primary/12 text-primary"
                      : "border-border/60 bg-card/70 text-muted-foreground hover:text-foreground",
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Month Calendar */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              className="flex size-10 items-center justify-center rounded-xl text-foreground hover:bg-muted active:scale-95"
              aria-label="Предыдущий месяц"
              onClick={() => {
                haptic("tick");
                setMonth((m) => shiftYearMonth(m, -1));
              }}
            >
              <ChevronLeft className="size-5" />
            </button>
            <p className="min-w-0 flex-1 truncate text-center text-base font-semibold capitalize">
              {formatYearMonth(month)}
            </p>
            <button
              type="button"
              disabled={!canNext}
              className="flex size-10 items-center justify-center rounded-xl text-foreground hover:bg-muted active:scale-95 disabled:opacity-30"
              aria-label="Следующий месяц"
              onClick={() => {
                if (!canNext) return;
                haptic("tick");
                setMonth((m) => shiftYearMonth(m, 1));
              }}
            >
              <ChevronRight className="size-5" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-y-1">
            {WEEKDAY_LABELS.map((label) => (
              <span
                key={label}
                className="py-0.5 text-center text-xs font-medium text-muted-foreground"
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
                  disabled={cell.disabled || isPast}
                  onClick={() => {
                    haptic("tap");
                    setSelectedDate(cell.date);
                  }}
                  className={cn(
                    "font-num relative flex h-12 flex-col items-center justify-center rounded-xl text-sm font-medium transition-all duration-150 active:scale-95 disabled:opacity-35",
                    cell.inMonth ? "text-foreground" : "text-muted-foreground",
                    isSelected
                      ? "bg-primary font-bold text-primary-foreground shadow-2xs"
                      : scheduled
                        ? "bg-primary/10 text-primary hover:bg-primary/16"
                        : "hover:bg-muted/70",
                    isToday && !isSelected ? "ring-1.5 ring-primary/45" : null,
                  )}
                >
                  <span>{Number(cell.date.slice(8))}</span>
                  <span className="mt-0.5 flex h-3 items-center justify-center">
                    {completed ? (
                      <Check
                        className={cn(
                          "size-3",
                          isSelected
                            ? "text-primary-foreground"
                            : "text-emerald-600 dark:text-emerald-400",
                        )}
                      />
                    ) : scheduled ? (
                      <Dumbbell
                        className={cn(
                          "size-2.5",
                          isSelected
                            ? "text-primary-foreground"
                            : "text-primary",
                        )}
                      />
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Selected Day Inspector */}
        {isEditableDate ? (
          <div className="surface-inset flex flex-col gap-2.5 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-sm font-semibold">
                <CalendarDays className="size-4 text-primary" />
                {selectedDate === today
                  ? "Сегодня"
                  : formatIsoDate(selectedDate, "d MMMM, EEE")}
              </span>
              {selectedDay?.templateName ? (
                <span className="truncate text-xs font-medium text-primary">
                  {selectedDay.templateName}
                </span>
              ) : (
                <span className="text-xs text-muted-foreground">Отдых</span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <Button
                type="button"
                size="sm"
                variant={
                  selectedDay?.isTraining === true ? "default" : "outline"
                }
                disabled={saving}
                onClick={() =>
                  void applyMutation({
                    action: "set_day",
                    date: selectedDate,
                    state: "training",
                    template_id: selectedDay?.pinnedTemplateId ?? null,
                  })
                }
              >
                Зал
              </Button>
              <Button
                type="button"
                size="sm"
                variant={
                  selectedDay?.isTraining === false && hasOverride
                    ? "default"
                    : "outline"
                }
                disabled={saving}
                onClick={() =>
                  void applyMutation({
                    action: "set_day",
                    date: selectedDate,
                    state: "rest",
                  })
                }
              >
                Отдых
              </Button>
              <Button
                type="button"
                size="sm"
                variant={!hasOverride ? "secondary" : "outline"}
                disabled={saving || !hasOverride}
                onClick={() =>
                  void applyMutation({
                    action: "clear_day",
                    date: selectedDate,
                  })
                }
              >
                По ритму
              </Button>
            </div>

            {selectedDay?.isTraining && activeTemplates.length > 1 ? (
              <div className="flex flex-col gap-1.5 pt-0.5">
                <span className="text-xs text-muted-foreground">
                  Шаблон в этот день:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      void applyMutation({
                        action: "set_day",
                        date: selectedDate,
                        state: "training",
                        template_id: null,
                      })
                    }
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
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
                          void applyMutation({
                            action: "set_day",
                            date: selectedDate,
                            state: "training",
                            template_id: tpl.id,
                          })
                        }
                        className={cn(
                          "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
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
              </div>
            ) : null}

            {selectedDate === today && selectedDay?.isTraining ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-0.5 w-full"
                disabled={saving}
                onClick={() => {
                  const tomorrow = nextIsoDate(today);
                  void applyMutation({
                    action: "postpone",
                    from_date: today,
                    to_date: tomorrow,
                    template_id: selectedDay.pinnedTemplateId ?? null,
                  });
                  setSelectedDate(tomorrow);
                }}
              >
                Перенести с сегодня на завтра
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
    </SheetFrame>
  );
}
