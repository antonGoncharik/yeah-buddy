"use client";

import { calendarToday } from "@/entities/day";
import {
  goalModeLine,
  ONBOARDING_GOAL_OPTIONS,
  type OnboardingGoal,
} from "@/entities/nutrition";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";

/** Selected goal tiles use filled primary — not outline / ring. */
export const GOAL_OPTION_SELECTED_CLASS =
  "rounded-[var(--radius-2xl)] bg-primary text-primary-foreground shadow-[0_8px_22px_-8px_color-mix(in_oklch,var(--primary)_45%,transparent)]";
export const GOAL_OPTION_UNSELECTED_CLASS = "card-surface hover:bg-muted/35";

export function GoalOptionButtons({
  value,
  onPick,
  size = "default",
}: {
  value: OnboardingGoal | null;
  onPick: (value: OnboardingGoal) => void;
  size?: "default" | "compact";
}) {
  const compact = size === "compact";
  const today = calendarToday();

  return (
    <div className="flex flex-col gap-2.5">
      {ONBOARDING_GOAL_OPTIONS.map((option) => {
        const selected = value === option.id;
        const voiced = option.id === "lose" || option.id === "gain";
        const line = selected && voiced ? goalModeLine(option.id, today) : null;
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={selected}
            className={cn(
              "w-full text-left transition-[transform,box-shadow,background-color,color] duration-300 ease-[var(--ease-out-soft)] active:scale-[0.98] motion-reduce:transition-none",
              compact ? "px-4 py-3" : "px-4 py-4",
              selected
                ? GOAL_OPTION_SELECTED_CLASS
                : GOAL_OPTION_UNSELECTED_CLASS,
            )}
            onClick={() => {
              if (!selected) {
                haptic("tick");
              } else {
                haptic("tap");
              }
              onPick(option.id);
            }}
          >
            <p className={cn("font-medium", compact ? "text-base" : "text-lg")}>
              {option.label}
            </p>
            <p
              className={cn(
                "text-sm",
                compact ? "mt-0.5" : "mt-1",
                selected
                  ? "text-primary-foreground/80"
                  : "text-muted-foreground",
              )}
            >
              {option.hint}
            </p>
            {line ? (
              <p
                className={cn(
                  "text-sm text-primary-foreground/90",
                  compact ? "mt-1.5" : "mt-2",
                )}
              >
                {line}
              </p>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
