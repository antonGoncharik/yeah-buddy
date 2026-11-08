"use client";

import { useState } from "react";
import { useDiaryDensity } from "@/entities/day";
import { quickAddGrams } from "@/entities/food";
import type { Food, MealType } from "@/entities/nutrition";
import { getMealLabel } from "@/entities/nutrition";
import { cn, LOAD_FAILED, reportActionError } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { addMealItemGrams } from "@/widgets/day";
import { FrequentFoodChips, useFrequentFoods } from "@/widgets/foods";

export function TodayQuickFoods({
  date,
  meals,
  mealId,
  onMealId,
  busy,
}: {
  date: string;
  meals: ReadonlyArray<{ id: string; meal_type: MealType }>;
  mealId: string;
  onMealId: (mealId: string) => void;
  busy: boolean;
}) {
  const { density } = useDiaryDensity();
  const compact = density === "compact";
  const foods = useFrequentFoods(8);
  const [addingId, setAddingId] = useState<string | null>(null);
  const meal = meals.find((item) => item.id === mealId) ?? meals[0];

  async function pick(food: Food) {
    if (addingId) {
      return;
    }
    const grams = quickAddGrams(food);
    if (grams == null || !meal) {
      return;
    }
    setAddingId(food.id);
    try {
      await addMealItemGrams({ date, mealId: meal.id, food, grams });
      haptic("commit");
    } catch (caught) {
      haptic("error");
      reportActionError(caught instanceof Error ? caught.message : LOAD_FAILED);
    } finally {
      setAddingId(null);
    }
  }

  if (foods.length === 0) {
    return null;
  }

  return (
    <div
      className={cn(
        "animate-rise flex flex-col",
        compact ? "gap-1.5" : "gap-2",
      )}
    >
      <div className="flex items-center justify-between gap-2 px-1">
        <p
          className={cn(
            "font-medium text-muted-foreground",
            compact ? "text-xs" : "text-sm",
          )}
        >
          Частые
        </p>
        {meal && meals.length > 1 ? (
          <button
            type="button"
            className="min-h-11 shrink-0 px-2 text-sm font-medium text-foreground"
            onClick={() => {
              const index = meals.findIndex((item) => item.id === meal.id);
              const next = meals[(index + 1) % meals.length];
              if (next) {
                haptic("tick");
                onMealId(next.id);
              }
            }}
          >
            в {getMealLabel(meal.meal_type)}
          </button>
        ) : null}
      </div>
      <FrequentFoodChips
        foods={foods}
        busy={busy}
        addingId={addingId}
        onPick={(food) => void pick(food)}
      />
    </div>
  );
}
