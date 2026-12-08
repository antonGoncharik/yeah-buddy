"use client";

import {
  WEEKDAY_SHORT_LABELS,
  WORKOUT_RHYTHM_PRESETS,
} from "@/entities/workout";
import { cn } from "@/shared/lib/core";

export function WorkoutScheduleRhythm({
  weekdays,
  saving,
  onToggleWeekday,
  onApplyPreset,
}: {
  weekdays: number[];
  saving: boolean;
  onToggleWeekday: (isoDay: number) => void;
  onApplyPreset: (weekdays: readonly number[]) => void;
}) {
  return (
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
              onClick={() => onToggleWeekday(isoDay)}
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
            preset.weekdays.every((day, index) => weekdays[index] === day);
          return (
            <button
              key={preset.id}
              type="button"
              disabled={saving}
              onClick={() => onApplyPreset(preset.weekdays)}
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
        В выбранные дни дневник «Сегодня» сам поставит режим «Зал» с повышенными
        углеводами, а шаблоны тренировок пойдут по очереди.
      </p>
    </div>
  );
}
