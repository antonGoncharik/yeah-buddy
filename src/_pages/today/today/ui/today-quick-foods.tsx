"use client";

import { useState } from "react";
import { useDiaryDensity } from "@/entities/day";
import { quickAddGrams } from "@/entities/food";
import type { Food, MealType } from "@/entities/nutrition";
import { getMealLabel } from "@/entities/nutrition";
import {
  cn,
  LOAD_FAILED,
  MEAL_UNDO_ACTION,
  reportActionError,
} from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { useUndoToast } from "@/shared/ui/undo-toast-provider";
import { addMealItemGrams, mealAddedLine, removeMealItem } from "@/widgets/day";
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
  const undo = useUndoToast();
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
      const itemId = await addMealItemGrams({
        date,
        mealId: meal.id,
        food,
        grams,
      });
      haptic("commit");
      if (itemId) {
        undo({
          message: mealAddedLine([food.name], grams),
          actionLabel: MEAL_UNDO_ACTION,
          onUndo: () => removeMealItem({ date, itemId }),
        });
      }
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
      <div className="flex flex-col gap-1.5 px-1">
        <p
          className={cn(
            "font-medium text-muted-foreground",
            compact ? "text-xs" : "text-sm",
          )}
        >
          Частые
        </p>
        {meals.length > 1 ? (
          <div className="flex flex-wrap gap-1.5">
            {meals.map((item) => {
              const active = item.id === meal?.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={cn(
                    "inline-flex min-h-9 items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    active
                      ? "border-primary/40 bg-primary/12 text-primary"
                      : "border-border/70 bg-card text-muted-foreground hover:text-foreground",
                  )}
                  onClick={() => {
                    if (item.id === meal?.id) {
                      return;
                    }
                    haptic("tick");
                    onMealId(item.id);
                  }}
                >
                  {getMealLabel(item.meal_type)}
                </button>
              );
            })}
          </div>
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
