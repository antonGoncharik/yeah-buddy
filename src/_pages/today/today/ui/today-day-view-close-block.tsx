"use client";

import type { DayWithMeals } from "@/entities/day";
import { TodayQuickFoods } from "./today-quick-foods";

export function TodayDayViewCloseBlock({
  dayHasItems,
  viewOnly,
  date,
  quickLogMealId,
  muscleNutritionHint,
  onQuickMealChange,
  busy,
  visibleMeals,
}: {
  dayHasItems: boolean;
  viewOnly: boolean;
  date: string;
  quickLogMealId: string | null;
  muscleNutritionHint: string | null;
  onQuickMealChange: (mealId: string) => void;
  busy: boolean;
  visibleMeals: DayWithMeals["meals"];
}) {
  if (!dayHasItems || viewOnly) {
    return null;
  }

  return (
    <>
      {muscleNutritionHint ? (
        <p className="text-sm text-muted-foreground">{muscleNutritionHint}</p>
      ) : null}
      {quickLogMealId ? (
        <TodayQuickFoods
          date={date}
          meals={visibleMeals.map((meal) => ({
            id: meal.id,
            meal_type: meal.meal_type,
          }))}
          mealId={quickLogMealId}
          onMealId={onQuickMealChange}
          busy={busy}
        />
      ) : null}
    </>
  );
}
