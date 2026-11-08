import { isLumpMealItem } from "@/lib/day/lump";
import { tempId } from "@/lib/day/optimistic";
import type { MealItem } from "@/lib/types";

/** Same row, new local id, so the undo does not collide with the deleted one. */
export function restoredMealItem(item: MealItem): MealItem {
  return { ...item, id: tempId("item") };
}

export function mealItemRestoreBody(
  item: MealItem,
): { foodId: string; grams: number } | Record<string, number | string> | null {
  if (isLumpMealItem(item)) {
    return {
      name: item.name_snapshot,
      protein: item.protein,
      fat: item.fat,
      carbs: item.carbs,
      kcal: item.kcal,
      grams: item.grams,
    };
  }
  if (!item.food_id) {
    return null;
  }
  return { foodId: item.food_id, grams: item.grams };
}
