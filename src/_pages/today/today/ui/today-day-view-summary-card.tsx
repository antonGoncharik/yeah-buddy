"use client";

import type { DayWithMeals } from "@/entities/day";
import { isTempId } from "@/entities/day";
import { DaySummary } from "@/widgets/day";

export function TodayDayViewSummaryCard({
  shownDay,
  fact,
  lastBodyWeight,
  lastWaist,
  weightSteady,
  priorProteinHits,
  foodStreakLine,
  trainingGap,
  weightGap,
  waistGap,
  writable,
  viewOnly,
  busy,
  saveBodyWeight,
  saveWaist,
}: {
  shownDay: DayWithMeals;
  fact: { protein: number; fat: number; carbs: number; kcal: number };
  lastBodyWeight: number | null;
  lastWaist: number | null;
  weightSteady: boolean;
  priorProteinHits: number;
  foodStreakLine: string | null;
  trainingGap: string | null;
  weightGap: string | null;
  waistGap: string | null;
  writable: boolean;
  viewOnly: boolean;
  busy: boolean;
  saveBodyWeight: (value: number | null) => Promise<void>;
  saveWaist: (value: number | null) => Promise<void>;
}) {
  return (
    <DaySummary
      day={shownDay}
      fact={fact}
      showWeight
      bodyWeight={shownDay.body_weight}
      lastBodyWeight={lastBodyWeight}
      waist={shownDay.waist_cm}
      lastWaist={lastWaist}
      weightSteady={weightSteady}
      priorProteinHits={priorProteinHits}
      foodStreakLine={foodStreakLine}
      trainingGap={trainingGap}
      weightGap={weightGap}
      waistGap={waistGap}
      share={writable}
      onSaveBodyWeight={viewOnly ? undefined : saveBodyWeight}
      onSaveWaist={viewOnly ? undefined : saveWaist}
      bodyWeightReadOnly={viewOnly}
      bodyWeightBusy={busy || isTempId(shownDay.id)}
    />
  );
}
