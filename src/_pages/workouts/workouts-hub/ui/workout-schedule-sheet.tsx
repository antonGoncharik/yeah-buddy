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
  daysUrl,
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
  isoWeekdayFromDate,
  normalizeTrainingWeekdays,
  readScheduleDays,
  readTrainingWeekdays,
  WEEKDAY_SHORT_LABELS,
  WORKOUT_RHYTHM_PRESETS,
} from "@/entities/workout";
import { forgetJson, mutateJson, putJson, writeJson } from "@/shared/api";
import {
  cn,
  LOAD_FAILED,
  reportActionError,
  useHorizontalSwipe,
} from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";
import { Segmented } from "@/shared/ui/segmented";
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
    initialDate <= maxDate ? initialDate : today,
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
  const [tab, setTab] = useState<"calendar" | "rhythm">("calendar");

  const cells = monthGrid(month, today, maxDate);
  const firstCell = cells[0]?.date;
  const lastCell = cells.at(-1)?.date;
  const canNext = canShiftYearMonthForward(month, today, maxDate);

  const calendarSwipe = useHorizontalSwipe({
    onSwipeLeft: () => {
      if (canNext) {
        haptic("tick");
        setMonth((m) => shiftYearMonth(m, 1));
      }
    },
    onSwipeRight: () => {
      haptic("tick");
      setMonth((m) => shiftYearMonth(m, -1));
    },
  });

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

  async function applyMutation(
    body: Record<string, unknown>,
    rollbackWeekdays?: number[],
  ) {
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
      forgetJson(daysUrl(today));
      if (body.action === "postpone" && typeof body.to_date === "string") {
        forgetJson(daysUrl(body.to_date));
      }
      await Promise.all([loadMonth(), onUpdated()]);
      haptic("success");
    } catch (caught) {
      if (rollbackWeekdays) {
        setWeekdays(rollbackWeekdays);
      }
      haptic("error");
      reportActionError(caught instanceof Error ? caught.message : LOAD_FAILED);
    } finally {
      setSaving(false);
    }
  }

  function toggleWeekday(isoDay: number) {
    haptic("tick");
    const prev = weekdays;
    const exists = prev.includes(isoDay);
    const next = exists
      ? prev.filter((item) => item !== isoDay)
      : normalizeTrainingWeekdays([...prev, isoDay]);
    setWeekdays(next);
    void applyMutation(
      { action: "set_weekdays", training_weekdays: next },
      prev,
    );
  }

  function applyPreset(presetDays: readonly number[]) {
    haptic("tap");
    const prev = weekdays;
    const next = normalizeTrainingWeekdays(presetDays);
    setWeekdays(next);
    void applyMutation(
      { action: "set_weekdays", training_weekdays: next },
      prev,
    );
  }

  const selectedDay = daysByDate[selectedDate] ?? null;
  const selectedIsoWeekday =
    selectedDay?.isoWeekday ?? isoWeekdayFromDate(selectedDate);
  const isRhythmTrainingDay = weekdays.includes(selectedIsoWeekday);
  const isSelectedPast = selectedDate < today;
  const isEditableDate =
    !isSelectedPast &&
    selectedDay?.sessionStatus !== "completed" &&
    selectedDay?.sessionStatus !== "planned";
  const hasOverride =
    selectedDay?.source === "override_training" ||
    selectedDay?.source === "override_rest";

  function markSelectedTraining() {
    if (saving || !isEditableDate) {
      return;
    }
    if (isRhythmTrainingDay && hasOverride && !selectedDay?.pinnedTemplateId) {
      void applyMutation({ action: "clear_day", date: selectedDate });
      return;
    }
    void applyMutation({
      action: "set_day",
      date: selectedDate,
      state: "training",
      template_id: selectedDay?.pinnedTemplateId ?? null,
    });
  }

  function markSelectedRest() {
    if (saving || !isEditableDate) {
      return;
    }
    if (!isRhythmTrainingDay) {
      if (hasOverride) {
        void applyMutation({ action: "clear_day", date: selectedDate });
      }
      return;
    }
    void applyMutation({
      action: "set_day",
      date: selectedDate,
      state: "rest",
    });
  }

  return (
    <SheetFrame title="Расписание тренировок" onCancel={onCancel}>
      <div className="flex flex-col gap-2.5">
        <Segmented
          value={tab}
          options={[
            { id: "calendar", label: "Календарь" },
            { id: "rhythm", label: "Ритм недели" },
          ]}
          onChange={setTab}
        />

        {tab === "rhythm" ? (
          <div className="surface-inset flex flex-col gap-2.5 px-3 py-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Постоянные дни недели
              </span>
              <span className="text-[11px] text-muted-foreground">
                Очередь по кругу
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
                      "flex h-10 items-center justify-center rounded-xl text-xs font-semibold transition-all duration-150 active:scale-95",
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

            <p className="text-[11px] leading-snug text-muted-foreground">
              В выбранные дни дневник «Сегодня» сам поставит режим «Зал» с
              повышенными углеводами, а шаблоны тренировок пойдут по очереди.
            </p>
          </div>
        ) : (
          <>
            {/* Month Calendar */}
            <div className="flex flex-col gap-1" {...calendarSwipe}>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  className="flex size-8 items-center justify-center rounded-xl text-foreground hover:bg-muted active:scale-95"
                  aria-label="Предыдущий месяц"
                  onClick={() => {
                    haptic("tick");
                    setMonth((m) => shiftYearMonth(m, -1));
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
                    if (!canNext) return;
                    haptic("tick");
                    setMonth((m) => shiftYearMonth(m, 1));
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
                        setSelectedDate(cell.date);
                      }}
                      className={cn(
                        "font-num relative flex h-9 flex-col items-center justify-center rounded-xl text-xs font-medium transition-all duration-150 active:scale-95 disabled:opacity-35",
                        cell.inMonth
                          ? "text-foreground"
                          : "text-muted-foreground",
                        isPast && !isSelected && !completed
                          ? "opacity-55"
                          : null,
                        isSelected
                          ? "bg-primary font-bold text-primary-foreground shadow-2xs"
                          : scheduled
                            ? "bg-primary/10 text-primary hover:bg-primary/16"
                            : "hover:bg-muted/70",
                        isToday && !isSelected
                          ? "ring-1.5 ring-primary/45"
                          : null,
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

            {/* Selected Day Inspector */}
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
                        void applyMutation({
                          action: "postpone",
                          from_date: today,
                          to_date: tomorrow,
                          template_id: selectedDay.pinnedTemplateId ?? null,
                        });
                        setSelectedDate(tomorrow);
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
                      onClick={markSelectedTraining}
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
                      onClick={markSelectedRest}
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
                          void applyMutation({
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
                              void applyMutation({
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
        )}
      </div>
    </SheetFrame>
  );
}
