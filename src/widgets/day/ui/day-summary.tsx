"use client";

import { useEffect, useRef, useState } from "react";
import { useDiaryDensity } from "@/entities/day";
import type { Day } from "@/entities/nutrition";
import {
  formatKcal,
  formatMacro,
  hundredWeightLine,
  kcalOverGoal,
  liveProteinHits,
  macrosClosedLine,
  overflowKcalLabel,
  PROTEIN_CLOSED_LABEL,
  PROTEIN_CLOSED_MS,
  proteinAlmostLine,
  proteinClosed,
  proteinWeekLine,
  STEADY_WEIGHT_LINE,
} from "@/entities/nutrition";
import { dayJoyMoment } from "@/entities/share";
import { cn } from "@/shared/lib/core";
import { AnimatedNumber } from "@/shared/ui/animated-number";
import { CookieDoodle } from "@/shared/ui/doodles";
import { useWiggle } from "@/shared/ui/wiggle-tap";
import { JoyShareButton } from "@/widgets/share/@x/day";
import { MacroBar } from "./day-summary-macro-bar";
import { WeightBlock } from "./day-summary-weight-block";

export function DaySummary({
  day,
  fact,
  showWeight = false,
  bodyWeight = null,
  lastBodyWeight = null,
  waist = null,
  lastWaist = null,
  bodyWeightReadOnly = false,
  bodyWeightBusy = false,
  weightSteady = false,
  priorProteinHits = 0,
  foodStreakLine = null,
  trainingGap = null,
  weightGap = null,
  waistGap = null,
  share = false,
  onSaveBodyWeight,
  onSaveWaist,
}: {
  day: Pick<
    Day,
    "target_protein" | "target_fat" | "target_carbs" | "target_kcal"
  >;
  fact: {
    protein: number;
    fat: number;
    carbs: number;
    kcal: number;
  };
  showWeight?: boolean;
  bodyWeight?: number | null;
  lastBodyWeight?: number | null;
  waist?: number | null;
  lastWaist?: number | null;
  bodyWeightReadOnly?: boolean;
  bodyWeightBusy?: boolean;
  weightSteady?: boolean;
  priorProteinHits?: number;
  foodStreakLine?: string | null;
  trainingGap?: string | null;
  weightGap?: string | null;
  waistGap?: string | null;
  share?: boolean;
  onSaveBodyWeight?: (value: number | null) => Promise<void>;
  onSaveWaist?: (value: number | null) => Promise<void>;
}) {
  const { density } = useDiaryDensity();
  const compact = density === "compact";
  const targetKcal = day.target_kcal;
  const overflow = kcalOverGoal(fact.kcal, targetKcal);
  const remainingProtein = day.target_protein - fact.protein;
  const closed = proteinClosed(remainingProtein, fact.protein);
  const hits = liveProteinHits(closed, priorProteinHits);
  const weekLine = proteinWeekLine(hits);
  const [flashClosed, setFlashClosed] = useState(false);
  const wasClosed = useRef(false);
  const cookie = useWiggle();
  const wiggleCookie = cookie.play;
  const almost = flashClosed
    ? null
    : proteinAlmostLine(remainingProtein, fact.protein);
  const macros = macrosClosedLine(fact, day);
  const hundred = hundredWeightLine(bodyWeight);
  const weightNote = hundred ?? (weightSteady ? STEADY_WEIGHT_LINE : null);
  const joy = share
    ? dayJoyMoment({
        proteinClosed: closed,
        bodyWeight,
        proteinHits: hits,
      })
    : null;
  useEffect(() => {
    if (!closed) {
      wasClosed.current = false;
      setFlashClosed(false);
      return;
    }
    if (wasClosed.current) {
      return;
    }
    wasClosed.current = true;
    setFlashClosed(true);
    wiggleCookie();
    const timer = window.setTimeout(() => {
      setFlashClosed(false);
    }, PROTEIN_CLOSED_MS);
    return () => window.clearTimeout(timer);
  }, [closed, wiggleCookie]);

  const glance = almost ?? trainingGap ?? foodStreakLine ?? weekLine ?? macros;
  const flavor = compact ? null : overflow ? overflowKcalLabel(true) : glance;
  const kcalOver = overflow && targetKcal > 0;
  const kcalRatio =
    targetKcal > 0 ? Math.min(Math.max(fact.kcal / targetKcal, 0), 1) : 0;
  const proteinRatio =
    day.target_protein > 0
      ? Math.min(Math.max(fact.protein / day.target_protein, 0), 1)
      : 0;
  const bodyMetrics = showWeight;
  const cookieButton = (
    <button
      type="button"
      aria-label="Печенье"
      className="text-primary/85 transition-transform active:scale-90"
      onClick={cookie.wiggle}
    >
      <span
        key={cookie.token}
        className={cn("inline-flex", cookie.className)}
        onAnimationEnd={cookie.onAnimationEnd}
      >
        <CookieDoodle className="size-3.5" />
      </span>
    </button>
  );

  return (
    <section
      className={cn(
        "card-surface flex flex-col px-4",
        compact ? "gap-2 py-2" : "gap-3.5 py-4",
      )}
    >
      {compact ? (
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-1.5 text-sm font-medium text-muted-foreground">
            {cookieButton}
            <span className="min-w-0 truncate">
              Белок{" "}
              <span className="font-num font-semibold text-foreground">
                {formatMacro(fact.protein)}
              </span>
              {day.target_protein > 0 ? (
                <span className="font-num font-medium">
                  {" "}
                  / {formatMacro(day.target_protein)}
                </span>
              ) : null}
            </span>
          </div>
          <p
            className={cn(
              "font-num shrink-0 text-right text-sm font-semibold",
              kcalOver && "text-destructive",
            )}
          >
            {formatKcal(fact.kcal)}
            {targetKcal > 0 ? (
              <span className="ml-1 font-medium text-muted-foreground">
                / {formatKcal(targetKcal)}
              </span>
            ) : null}
            <span className="ml-1 font-sans font-medium text-muted-foreground">
              ккал
            </span>
          </p>
        </div>
      ) : (
        <div className="surface-inset flex items-center justify-between gap-4 rounded-2xl bg-[linear-gradient(135deg,color-mix(in_oklch,var(--primary)_8%,var(--card)),color-mix(in_oklch,var(--muted)_46%,var(--card)))] px-4 py-3.5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold tracking-[0.05em] text-muted-foreground uppercase">
                Энергия за день
              </span>
              {flashClosed ? (
                <span className="animate-fade rounded-full bg-primary/14 px-2 py-0.5 text-[11px] font-semibold text-primary">
                  {PROTEIN_CLOSED_LABEL}
                </span>
              ) : null}
            </div>
            <p
              className={cn(
                "font-num mt-1 text-3xl font-bold leading-none",
                kcalOver && "text-destructive",
              )}
            >
              <AnimatedNumber
                value={fact.kcal}
                format={(n) => formatKcal(Math.round(n))}
              />
              {targetKcal > 0 ? (
                <span className="ml-1.5 text-base font-medium text-muted-foreground">
                  / {formatKcal(targetKcal)}{" "}
                  <span className="font-sans text-sm">ккал</span>
                </span>
              ) : null}
            </p>
            {flavor ? (
              <p className="mt-2 text-xs leading-snug text-muted-foreground">
                {flavor}
              </p>
            ) : null}
          </div>

          <div className="flex shrink-0 flex-col items-center gap-1">
            <svg aria-hidden viewBox="0 0 56 56" className="size-15 -rotate-90">
              <circle
                cx="28"
                cy="28"
                r="23"
                fill="none"
                stroke="currentColor"
                strokeWidth="4.5"
                className="text-foreground/10"
              />
              <circle
                cx="28"
                cy="28"
                r="23"
                fill="none"
                strokeWidth="4.5"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray={100}
                strokeDashoffset={100 - Math.round(kcalRatio * 100)}
                className={cn(
                  "transition-[stroke-dashoffset,stroke] duration-700 ease-[var(--ease-out-soft)] motion-reduce:transition-none",
                  kcalOver ? "stroke-destructive" : "stroke-foreground/80",
                )}
              />
              <circle
                cx="28"
                cy="28"
                r="15"
                fill="none"
                stroke="currentColor"
                strokeWidth="4.5"
                className="text-primary/15"
              />
              <circle
                cx="28"
                cy="28"
                r="15"
                fill="none"
                stroke="var(--macro-protein)"
                strokeWidth="4.5"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray={100}
                strokeDashoffset={100 - Math.round(proteinRatio * 100)}
                className="transition-[stroke-dashoffset,stroke] duration-700 ease-[var(--ease-out-soft)] motion-reduce:transition-none"
              />
            </svg>
            <div className="flex items-center gap-2 text-[10px] leading-none text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <span
                  aria-hidden
                  className={cn(
                    "size-1.5 rounded-full",
                    kcalOver ? "bg-destructive" : "bg-foreground/75",
                  )}
                />
                ккал
              </span>
              <span className="inline-flex items-center gap-1">
                <span
                  aria-hidden
                  className="size-1.5 rounded-full bg-[var(--macro-protein)]"
                />
                белок
              </span>
            </div>
          </div>
        </div>
      )}

      {joy && !compact ? <JoyShareButton moment={joy} /> : null}

      <div
        className={cn(
          compact
            ? "grid grid-cols-[auto_minmax(0,1fr)_auto_auto_auto] items-center gap-x-2 gap-y-1 text-sm text-muted-foreground"
            : "grid grid-cols-3 gap-2",
        )}
      >
        <MacroBar
          label="Белки"
          metric="protein"
          fact={fact.protein}
          plan={day.target_protein}
          barClass="bg-[var(--macro-protein)]"
          compact={compact}
          celebrateOverflow
          icon={cookieButton}
        />
        <MacroBar
          label="Жиры"
          metric="fat"
          fact={fact.fat}
          plan={day.target_fat}
          barClass="bg-[var(--macro-fat)]"
          compact={compact}
        />
        <MacroBar
          label="Углеводы"
          metric="carbs"
          fact={fact.carbs}
          plan={day.target_carbs}
          barClass="bg-[var(--macro-carbs)]"
          compact={compact}
        />
      </div>
      {bodyMetrics ? (
        <div
          className={cn(
            "flex flex-col border-t border-border/60",
            compact ? "gap-2 pt-3" : "gap-3 pt-3.5",
          )}
        >
          <WeightBlock
            bodyWeight={bodyWeight}
            lastBodyWeight={lastBodyWeight}
            waist={waist}
            lastWaist={lastWaist}
            readOnly={bodyWeightReadOnly}
            busy={bodyWeightBusy}
            note={compact ? null : weightNote}
            weightGap={weightGap}
            waistGap={waistGap}
            wide
            divided={false}
            onSave={onSaveBodyWeight}
            onSaveWaist={onSaveWaist}
          />
        </div>
      ) : null}
    </section>
  );
}
