"use client";

import type { WorkoutSet } from "@/entities/workout";
import { parseRir, type SetDraft } from "@/entities/workout";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";

const RESERVE_CHOICES = [0, 1, 2, 3] as const;

export function SessionSetReservePicker({
  set,
  draft,
  disabled,
  onDraft,
}: {
  set: WorkoutSet;
  draft: SetDraft;
  disabled: boolean;
  onDraft: (patch: Partial<SetDraft>) => void;
}) {
  const typedReserve = parseRir(draft.rir);
  const shownReserve = typedReserve ?? set.planned_rir;

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-muted-foreground">
        Повторов в запасе
      </span>
      <div className="grid grid-cols-4 gap-1.5">
        {RESERVE_CHOICES.map((choice) => {
          const selected = shownReserve === choice;
          return (
            <button
              key={choice}
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              className={cn(
                "h-11 rounded-xl border text-base font-semibold transition-[transform,background-color,color,border-color] duration-150 active:scale-[0.97] disabled:opacity-50 motion-reduce:transition-none",
                choice !== 0 && "font-num",
                choice === 0 && "text-sm",
                selected
                  ? "border-primary bg-primary text-primary-foreground shadow-xs"
                  : "border-border/65 bg-card text-foreground shadow-2xs hover:bg-muted/40",
              )}
              onClick={() => {
                if (typedReserve == null && set.planned_rir === choice) {
                  return;
                }
                haptic("tick");
                onDraft({
                  rir: typedReserve === choice ? "" : String(choice),
                });
              }}
            >
              {choice === 0 ? "отказ" : choice}
            </button>
          );
        })}
      </div>
    </div>
  );
}
