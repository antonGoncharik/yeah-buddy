import { shiftIsoDate } from "@/entities/day/@x/food";
import { createSupabaseServerClient } from "@/shared/lib/supabase/index.server";

import { rankFrequentGrams } from "./frequent-grams";
import { type PortionChip, portionChips } from "./portions";
import { getFood } from "./store";

export interface FoodPortionSummary {
  chips: PortionChip[];
  frequentGrams: number[];
}

export async function listFoodPortionSummary(
  userId: string,
  foodId: string,
  today: string,
): Promise<FoodPortionSummary | null> {
  const food = await getFood(userId, foodId);
  if (!food) {
    return null;
  }

  const supabase = createSupabaseServerClient();
  const result = await supabase
    .from("meal_items")
    .select("grams, created_at, meals!inner(days!inner(date))")
    .eq("user_id", userId)
    .eq("food_id", foodId)
    .order("created_at", { ascending: false })
    .limit(60);

  if (result.error) {
    throw result.error;
  }

  const logs = (result.data ?? []).flatMap((row) => {
    const grams = Number(row.grams);
    const date = readDate(row.meals);
    if (!(grams > 0) || !date) {
      return [];
    }
    return [{ date, grams }];
  });

  return {
    chips: portionChips({
      logs,
      today,
      pieceGrams: food.default_portion_g,
      pieceLabel: food.default_portion_label,
    }),
    frequentGrams: rankFrequentGrams(logs, today, { minCount: 2, limit: 4 }),
  };
}

export async function listPortionChips(
  userId: string,
  foodId: string,
  today: string,
): Promise<PortionChip[] | null> {
  const summary = await listFoodPortionSummary(userId, foodId, today);
  return summary ? summary.chips : null;
}

export async function listUserFrequentGrams(
  userId: string,
  today: string,
): Promise<number[]> {
  const since = shiftIsoDate(today, -60);
  const supabase = createSupabaseServerClient();
  const result = await supabase
    .from("meal_items")
    .select("grams, created_at, meals!inner(days!inner(date))")
    .eq("user_id", userId)
    .gt("grams", 0)
    .order("created_at", { ascending: false })
    .limit(300);

  if (result.error) {
    throw result.error;
  }

  const logs = (result.data ?? []).flatMap((row) => {
    const grams = Number(row.grams);
    const date = readDate(row.meals);
    if (!(grams > 0) || !date || date < since) {
      return [];
    }
    return [{ date, grams }];
  });

  return rankFrequentGrams(logs, today, { minCount: 2, limit: 6 });
}

function readDate(meals: unknown): string | null {
  const meal = Array.isArray(meals) ? meals[0] : meals;
  if (typeof meal !== "object" || meal == null) {
    return null;
  }
  const days = "days" in meal ? meal.days : null;
  const day = Array.isArray(days) ? days[0] : days;
  if (typeof day !== "object" || day == null || !("date" in day)) {
    return null;
  }
  return typeof day.date === "string" ? day.date.slice(0, 10) : null;
}
