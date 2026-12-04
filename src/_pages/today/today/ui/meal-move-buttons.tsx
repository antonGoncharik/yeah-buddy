"use client";

import { isTempId } from "@/entities/day";
import type { MealType } from "@/entities/nutrition";
import { getMealLabel } from "@/entities/nutrition";

export function MealMoveButtons({
  meals,
  currentMealId,
  itemId,
  disabled,
  onMove,
}: {
  meals: ReadonlyArray<{ id: string; meal_type: MealType }>;
  currentMealId: string;
  itemId: string;
  disabled: boolean;
  onMove: (mealId: string) => void;
}) {
  const others = meals.filter(
    (meal) => meal.id !== currentMealId && !isTempId(meal.id),
  );
  if (isTempId(itemId) || isTempId(currentMealId)) {
    return null;
  }
  if (others.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-1">
      <span className="mr-0.5 text-xs text-muted-foreground">Перенести:</span>
      {others.map((meal) => (
        <button
          key={meal.id}
          type="button"
          className="h-7 rounded-lg bg-muted/65 px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted active:scale-95 disabled:opacity-50"
          disabled={disabled}
          onClick={() => onMove(meal.id)}
        >
          {getMealLabel(meal.meal_type)}
        </button>
      ))}
    </div>
  );
}
