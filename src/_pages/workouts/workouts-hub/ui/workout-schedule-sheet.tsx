"use client";

import { useCallback, useEffect, useState } from "react";
import {
  canShiftYearMonthForward,
  clampYearMonth,
  daysUrl,
  monthGrid,
  shiftIsoDate,
  shiftYearMonth,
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
} from "@/entities/workout";
import { forgetJson, mutateJson, putJson, writeJson } from "@/shared/api";
import { LOAD_FAILED, reportActionError } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { Segmented } from "@/shared/ui/segmented";
import { SheetFrame } from "@/shared/ui/sheet-frame";
import { WorkoutScheduleCalendar } from "./workout-schedule-calendar";
import { WorkoutScheduleRhythm } from "./workout-schedule-rhythm";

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
          <WorkoutScheduleRhythm
            weekdays={weekdays}
            saving={saving}
            onToggleWeekday={toggleWeekday}
            onApplyPreset={applyPreset}
          />
        ) : (
          <WorkoutScheduleCalendar
            today={today}
            month={month}
            cells={cells}
            canNext={canNext}
            daysByDate={daysByDate}
            selectedDate={selectedDate}
            selectedDay={selectedDay}
            saving={saving}
            isEditableDate={isEditableDate}
            isSelectedPast={isSelectedPast}
            activeTemplates={activeTemplates}
            onSelectDate={setSelectedDate}
            onShiftMonth={(delta) =>
              setMonth((current) => shiftYearMonth(current, delta))
            }
            onMarkTraining={markSelectedTraining}
            onMarkRest={markSelectedRest}
            onApply={(body) => void applyMutation(body)}
          />
        )}
      </div>
    </SheetFrame>
  );
}
