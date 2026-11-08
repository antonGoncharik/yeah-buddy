import type { DayWithMeals } from "@/entities/day/@x/food";
import { MealConflictError } from "@/entities/day/@x/food";
import {
  assertUserDayWritable,
  getDateForMeal,
  getDayByDate,
} from "@/entities/day/@x/food/index.server";

import { createSupabaseServerClient } from "@/shared/lib/supabase/index.server";

import { NamedMealNotFoundError } from "./errors";
import { getNamedMealDetail } from "./read";

export async function applyNamedMeal(
  userId: string,
  mealId: string,
  namedMealId: string,
  replace: boolean,
): Promise<DayWithMeals> {
  const date = await getDateForMeal(userId, mealId);
  if (!date) {
    throw new Error("Meal not found");
  }
  await assertUserDayWritable(userId, date);

  const day = await getDayByDate(userId, date);
  if (!day) {
    throw new Error("Meal not found");
  }
  const target = day.meals.find((meal) => meal.id === mealId);
  if (!target) {
    throw new Error("Meal not found");
  }

  const source = await getNamedMealDetail(userId, namedMealId);
  if (!source || source.items.length === 0) {
    throw new NamedMealNotFoundError();
  }

  if (target.items.length > 0 && !replace) {
    throw new MealConflictError();
  }

  const supabase = createSupabaseServerClient();
  if (target.items.length > 0) {
    const deleted = await supabase
      .from("meal_items")
      .delete()
      .eq("meal_id", mealId)
      .eq("user_id", userId);
    if (deleted.error) {
      throw deleted.error;
    }
  }

  const inserted = await supabase.from("meal_items").insert(
    source.items.map((item) => ({
      user_id: userId,
      meal_id: mealId,
      food_id: item.food_id,
      name_snapshot: item.name_snapshot,
      grams: item.grams,
      protein: item.protein,
      fat: item.fat,
      carbs: item.carbs,
      kcal: item.kcal,
      per_100_snapshot: item.per_100_snapshot,
    })),
  );
  if (inserted.error) {
    throw inserted.error;
  }

  const next = await getDayByDate(userId, date);
  if (!next) {
    throw new Error("Day lookup failed");
  }
  return next;
}
