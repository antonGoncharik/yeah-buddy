"use client";

import { ArrowLeftRight } from "lucide-react";
import type { DayType } from "@/entities/nutrition";
import {
  DAY_TYPE_LABELS,
  formatKcal,
  kcalOverGoal,
  proteinInGoal,
} from "@/entities/nutrition";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { AnimatedNumber } from "@/shared/ui/animated-number";
import { CookieDoodle, DumbbellDoodle } from "@/shared/ui/doodles";
import { FoldChevron } from "@/shared/ui/fold-chevron";

export function TodayDayStrip({
  training,
  gymEnabled,
  busy,
  viewOnly,
  remainingKcal,
  remainingProtein,
  factKcal = 0,
  targetKcal = 0,
  factProtein = 0,
  targetProtein = 0,
  filledMeals,
  summaryOpen,
  onToggleSummary,
  onSwitchType,
  weightHint = null,
  onRecordWeight,
}: {
  training: boolean;
  gymEnabled: boolean;
  busy: boolean;
  viewOnly: boolean;
  remainingKcal: number;
  remainingProtein: number;
  factKcal?: number;
  targetKcal?: number;
  factProtein?: number;
  targetProtein?: number;
  filledMeals?: number;
  summaryOpen: boolean;
  onToggleSummary: () => void;
  onSwitchType: (dayType: DayType) => Promise<void>;
  weightHint?: string | null;
  onRecordWeight?: () => void;
}) {
  const kcalExceeded = remainingKcal < 0;
  const kcalOver =
    targetKcal > 0 ? kcalOverGoal(factKcal, targetKcal) : kcalExceeded;
  const proteinClosed =
    targetProtein > 0
      ? proteinInGoal(factProtein, targetProtein)
      : remainingProtein <= 0 && factProtein > 0;
  const proteinLeft = Math.max(0, Math.round(remainingProtein));
  const kcalRatio =
    targetKcal > 0 ? Math.min(Math.max(factKcal / targetKcal, 0), 1) : 0;
  const proteinRatio =
    targetProtein > 0
      ? Math.min(Math.max(factProtein / targetProtein, 0), 1)
      : 0;
  const mealDots =
    filledMeals != null && filledMeals < 4
      ? Math.max(0, Math.min(4, filledMeals))
      : null;

  const dayIcon = training ? (
    <DumbbellDoodle className="h-3 w-5.5 shrink-0" />
  ) : (
    <CookieDoodle className="size-3.5 shrink-0" />
  );

  return (
    <div
      className={cn(
        "card-surface flex flex-wrap items-center gap-2 p-2",
        proteinClosed ? "border-primary/25" : "border-border/50",
      )}
    >
      {gymEnabled ? (
        <button
          type="button"
          role="switch"
          aria-checked={training}
          aria-label={
            training
              ? "Сейчас тренировка. Переключить на отдых"
              : "Сейчас отдых. Переключить на тренировку"
          }
          className="inline-flex h-11 shrink-0 items-center gap-1 rounded-full bg-muted/70 p-1 pr-2.5 text-sm font-semibold transition-[transform,background-color] duration-200 ease-[var(--ease-out-soft)] active:scale-[0.97] disabled:opacity-60"
          disabled={busy || viewOnly}
          onClick={() => {
            haptic("tap");
            void onSwitchType(training ? "rest" : "training");
          }}
        >
          <span
            className={cn(
              "inline-flex size-8 items-center justify-center rounded-full transition-colors",
              training
                ? "bg-primary text-primary-foreground"
                : "bg-card text-primary shadow-2xs",
            )}
          >
            {dayIcon}
          </span>
          <span className="px-0.5">
            {training ? DAY_TYPE_LABELS.training : DAY_TYPE_LABELS.rest}
          </span>
          <ArrowLeftRight
            className="size-3.5 text-muted-foreground"
            aria-hidden
          />
        </button>
      ) : null}

      <button
        type="button"
        className="flex min-h-11 w-full min-w-0 basis-full items-center gap-2.5 rounded-xl px-2 py-1 text-left transition-colors duration-200 ease-[var(--ease-out-soft)] hover:bg-primary/6"
        aria-expanded={summaryOpen}
        onClick={() => {
          haptic("tap");
          onToggleSummary();
        }}
      >
        {targetKcal > 0 || targetProtein > 0 ? (
          <svg
            aria-hidden
            viewBox="0 0 36 36"
            className="size-9 shrink-0 -rotate-90"
          >
            <circle
              cx="18"
              cy="18"
              r="14.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              className="text-foreground/10"
            />
            <circle
              cx="18"
              cy="18"
              r="14.5"
              fill="none"
              strokeWidth="3"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray={100}
              strokeDashoffset={100 - Math.round(kcalRatio * 100)}
              className={cn(
                "transition-[stroke-dashoffset,stroke] duration-700 ease-[var(--ease-out-soft)] motion-reduce:transition-none",
                kcalOver ? "stroke-destructive" : "stroke-foreground/75",
              )}
            />
            <circle
              cx="18"
              cy="18"
              r="9.2"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              className="text-primary/15"
            />
            <circle
              cx="18"
              cy="18"
              r="9.2"
              fill="none"
              stroke="var(--macro-protein)"
              strokeWidth="3"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray={100}
              strokeDashoffset={100 - Math.round(proteinRatio * 100)}
              className="transition-[stroke-dashoffset,stroke] duration-700 ease-[var(--ease-out-soft)] motion-reduce:transition-none"
            />
          </svg>
        ) : null}

        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span
            className={cn(
              "truncate text-sm leading-tight",
              kcalOver
                ? "font-semibold text-destructive"
                : "font-semibold text-foreground",
            )}
          >
            {kcalExceeded ? (
              <>
                сверх{" "}
                <AnimatedNumber
                  value={-remainingKcal}
                  format={(n) => formatKcal(Math.round(n))}
                  className="font-num"
                />{" "}
                ккал
              </>
            ) : (
              <>
                осталось{" "}
                <AnimatedNumber
                  value={Math.max(0, remainingKcal)}
                  format={(n) => formatKcal(Math.round(n))}
                  className="font-num"
                />{" "}
                ккал
              </>
            )}
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 truncate text-xs leading-tight",
              proteinClosed
                ? "font-semibold text-primary"
                : "font-medium text-muted-foreground",
            )}
          >
            <span
              aria-hidden
              className="size-1.5 shrink-0 rounded-full bg-[var(--macro-protein)]"
            />
            {proteinClosed ? (
              "белок закрыт ✓"
            ) : (
              <>
                белок{" "}
                <AnimatedNumber
                  value={proteinLeft}
                  format={(n) => String(Math.round(n))}
                  className="font-num"
                />{" "}
                г
              </>
            )}
          </span>
        </span>

        {mealDots != null ? (
          <span
            className="hidden shrink-0 items-center gap-1 min-[380px]:flex"
            aria-hidden
          >
            {[0, 1, 2, 3].map((index) => (
              <span
                key={index}
                className={cn(
                  "size-1.5 rounded-full transition-colors duration-300",
                  index < mealDots ? "bg-primary" : "bg-foreground/15",
                )}
              />
            ))}
          </span>
        ) : null}

        <FoldChevron open={summaryOpen} />
      </button>
      {weightHint && onRecordWeight ? (
        <button
          type="button"
          className="mt-0.5 flex min-h-10 w-full basis-full items-center border-t border-border/35 px-1.5 text-left text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          onClick={() => {
            haptic("tap");
            onRecordWeight();
          }}
        >
          {weightHint}
        </button>
      ) : null}
    </div>
  );
}
