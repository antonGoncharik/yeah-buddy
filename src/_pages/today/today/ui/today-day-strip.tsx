"use client";

import { ArrowLeftRight } from "lucide-react";
import type { DayType, MacroMetric } from "@/entities/nutrition";
import {
  DAY_TYPE_LABELS,
  formatKcal,
  kcalOverGoal,
} from "@/entities/nutrition";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { AnimatedNumber } from "@/shared/ui/animated-number";
import { CookieDoodle, DumbbellDoodle } from "@/shared/ui/doodles";
import { FoldChevron } from "@/shared/ui/fold-chevron";
import { type GlanceMacroMark, glanceMacroMarks } from "./glance-macros";

const ARC_GAP = 8;
const MACRO_STROKE: Record<MacroMetric, string> = {
  protein: "var(--macro-protein)",
  fat: "var(--macro-fat)",
  carbs: "var(--macro-carbs)",
};

export function TodayDayStrip({
  training,
  gymEnabled,
  busy,
  viewOnly,
  remainingKcal,
  factKcal = 0,
  targetKcal = 0,
  factProtein = 0,
  targetProtein = 0,
  factFat = 0,
  targetFat = 0,
  factCarbs = 0,
  targetCarbs = 0,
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
  factKcal?: number;
  targetKcal?: number;
  factProtein?: number;
  targetProtein?: number;
  factFat?: number;
  targetFat?: number;
  factCarbs?: number;
  targetCarbs?: number;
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
  const marks = glanceMacroMarks({
    protein: factProtein,
    fat: factFat,
    carbs: factCarbs,
    targetProtein,
    targetFat,
    targetCarbs,
  });
  const visibleMarks = marks.filter((mark) => mark.active);
  const macrosClosed =
    visibleMarks.length > 0 && visibleMarks.every((mark) => mark.closed);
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
        macrosClosed ? "border-primary/25" : "border-border/50",
      )}
    >
      {gymEnabled ? (
        <div className="flex w-full min-w-0 items-center gap-2">
          <button
            type="button"
            role="switch"
            aria-checked={training}
            aria-label={
              training
                ? "Сейчас тренировка. Переключить на отдых"
                : "Сейчас отдых. Переключить на тренировку"
            }
            className="inline-flex h-11 min-w-0 shrink items-center gap-1 rounded-full bg-muted/70 p-1 pr-2.5 text-sm font-semibold transition-[transform,background-color] duration-200 ease-[var(--ease-out-soft)] active:scale-[0.97] disabled:opacity-60"
            disabled={busy || viewOnly}
            onClick={() => {
              haptic("tap");
              void onSwitchType(training ? "rest" : "training");
            }}
          >
            <span
              className={cn(
                "inline-flex size-8 shrink-0 items-center justify-center rounded-full transition-colors",
                training
                  ? "bg-primary text-primary-foreground"
                  : "bg-card text-primary shadow-2xs",
              )}
            >
              {dayIcon}
            </span>
            <span className="truncate px-0.5">
              {training ? DAY_TYPE_LABELS.training : DAY_TYPE_LABELS.rest}
            </span>
            <ArrowLeftRight
              className="size-3.5 shrink-0 text-muted-foreground"
              aria-hidden
            />
          </button>
          {visibleMarks.length > 0 ? (
            <span className="ml-auto shrink-0">
              <MacroRings marks={visibleMarks} />
            </span>
          ) : null}
        </div>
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
        {!gymEnabled && visibleMarks.length > 0 ? (
          <MacroRings marks={visibleMarks} />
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
          {visibleMarks.length > 0 ? (
            <span className="inline-flex min-w-0 items-center gap-2 truncate text-xs leading-tight">
              {visibleMarks.map((mark) => (
                <span
                  key={mark.metric}
                  className={cn(
                    "inline-flex items-center gap-1",
                    mark.closed
                      ? "font-semibold"
                      : "font-medium text-muted-foreground",
                  )}
                  style={
                    mark.closed
                      ? { color: MACRO_STROKE[mark.metric] }
                      : undefined
                  }
                >
                  <span
                    aria-hidden
                    className="size-1.5 shrink-0 rounded-full"
                    style={{ background: MACRO_STROKE[mark.metric] }}
                  />
                  {mark.letter}
                  {mark.closed ? " ✓" : ""}
                </span>
              ))}
            </span>
          ) : null}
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

function MacroRings({ marks }: { marks: GlanceMacroMark[] }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 36 36"
      className="size-11 shrink-0 -rotate-90"
    >
      {marks.map((mark, index) => (
        <MacroArc
          key={mark.metric}
          index={index}
          count={marks.length}
          ratio={mark.ratio}
          color={MACRO_STROKE[mark.metric]}
        />
      ))}
    </svg>
  );
}

function MacroArc({
  index,
  count,
  ratio,
  color,
}: {
  index: number;
  count: number;
  ratio: number;
  color: string;
}) {
  const slot = (100 - ARC_GAP * count) / count;
  const start = index * (slot + ARC_GAP);
  const filled = slot * ratio;
  return (
    <>
      <circle
        cx="18"
        cy="18"
        r="13.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        pathLength={100}
        strokeDasharray={`${slot} ${100 - slot}`}
        strokeDashoffset={-start}
        className="text-foreground/12"
      />
      {filled > 0.5 ? (
        <circle
          cx="18"
          cy="18"
          r="13.5"
          fill="none"
          stroke={color}
          strokeWidth="4"
          pathLength={100}
          strokeDasharray={`${filled} ${100 - filled}`}
          strokeDashoffset={-start}
          className="transition-[stroke-dasharray] duration-700 ease-[var(--ease-out-soft)] motion-reduce:transition-none"
        />
      ) : null}
    </>
  );
}
