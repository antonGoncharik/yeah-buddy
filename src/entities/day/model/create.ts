import { isStarterMealTemplate } from "@/entities/food/@x/day";
import { getActiveMealTemplate } from "@/entities/food/@x/day/index.server";

import type {
  DayType,
  MealTemplateDetail,
  MealType,
} from "@/entities/nutrition/@x/day";
import {
  calcKcalFromMacros,
  defaultMacroGoals,
  getMealOrder,
  isMealType,
  type Macros,
  MEAL_DISPLAY_ORDER,
} from "@/entities/nutrition/@x/day";
import { carbsForDay } from "@/entities/nutrition/@x/day/index.server";
import { resolveDayTypeForUser } from "@/entities/user/@x/day";
import { getUserSettings } from "@/entities/user/@x/day/index.server";

import { isCurrentPhaseDeload } from "@/entities/workout/@x/day/index.server";

import { createSupabaseServerClient } from "@/shared/lib/supabase/index.server";

import { DayConflictError } from "./dates";
import type { DayWithMeals } from "./map";
import { buildMealItemRow } from "./meal-items";
import { getDayByDate } from "./store";
import { assertUserDayWritable } from "./writable";

export async function createDayFromTemplate(
  userId: string,
  date: string,
  dayType: DayType,
): Promise<DayWithMeals> {
  const { catchUp } = await assertUserDayWritable(userId, date);
  const existing = await getDayByDate(userId, date);
  if (existing) {
    throw new DayConflictError();
  }

  const settings = await getUserSettings(userId);
  const resolvedType = resolveDayTypeForUser(settings, dayType);
  const supabase = createSupabaseServerClient();
  const targets = await getTargets(userId, resolvedType);
  const created = await supabase
    .from("days")
    .insert({
      user_id: userId,
      date,
      is_training_day: resolvedType === "training",
      target_protein: targets.protein,
      target_fat: targets.fat,
      target_carbs: targets.carbs,
      caught_up: catchUp,
    })
    .select("*")
    .single();

  if (created.error) {
    if (created.error.code === "23505") {
      throw new DayConflictError();
    }
    throw created.error;
  }

  const dayId = String(created.data.id);
  const mealIds = await insertEmptyMeals(supabase, userId, dayId);
  await writeTemplateItems(
    supabase,
    userId,
    mealIds,
    await getActiveMealTemplate(userId, resolvedType),
  );

  const day = await getDayByDate(userId, date);
  if (!day) {
    throw new Error("Day lookup failed");
  }

  return day;
}

export async function writeTemplateItems(
  supabase: ReturnType<typeof createSupabaseServerClient>,
  userId: string,
  mealIds: Map<MealType, string>,
  template: MealTemplateDetail | null,
): Promise<void> {
  if (!template || template.items.length === 0) {
    return;
  }
  // Old accounts may still hold the built-in oatmeal menu — leave the day empty.
  if (isStarterMealTemplate(template)) {
    return;
  }

  const rows = [];
  for (const item of template.items) {
    const mealId = mealIds.get(item.meal_type);
    if (!mealId || !(item.grams > 0)) {
      continue;
    }

    rows.push(
      buildMealItemRow({
        userId,
        mealId,
        foodId: item.food.id,
        name: item.food.name,
        grams: item.grams,
        per100: {
          protein: item.food.protein_per_100,
          fat: item.food.fat_per_100,
          carbs: item.food.carbs_per_100,
          kcal: item.food.kcal_per_100,
        },
      }),
    );
  }

  if (rows.length === 0) {
    return;
  }

  const inserted = await supabase.from("meal_items").insert(rows);
  if (inserted.error) {
    throw inserted.error;
  }
}

export async function insertEmptyMeals(
  supabase: ReturnType<typeof createSupabaseServerClient>,
  userId: string,
  dayId: string,
): Promise<Map<MealType, string>> {
  const inserted = await supabase
    .from("meals")
    .insert(
      MEAL_DISPLAY_ORDER.map((mealType) => ({
        user_id: userId,
        day_id: dayId,
        meal_type: mealType,
        sort_order: getMealOrder(mealType),
      })),
    )
    .select("id, meal_type");

  if (inserted.error || !inserted.data) {
    throw inserted.error ?? new Error("Meal insert failed");
  }

  const mealIds = new Map<MealType, string>();
  for (const row of inserted.data) {
    if (isMealType(row.meal_type) && typeof row.id === "string") {
      mealIds.set(row.meal_type, row.id);
    }
  }

  return mealIds;
}

export async function getTargets(
  userId: string,
  dayType: DayType,
): Promise<Macros> {
  const settings = await getUserSettings(userId);
  const fallback = defaultMacroGoals(dayType);
  const protein =
    (dayType === "training"
      ? settings?.training_protein
      : settings?.rest_protein) ?? fallback.protein;
  const fat =
    (dayType === "training" ? settings?.training_fat : settings?.rest_fat) ??
    fallback.fat;
  const restCarbs = settings?.rest_carbs ?? defaultMacroGoals("rest").carbs;
  const trainingCarbs =
    settings?.training_carbs ?? defaultMacroGoals("training").carbs;
  const deload =
    dayType === "training" ? await isCurrentPhaseDeload(userId) : false;
  const carbs = carbsForDay({
    dayType,
    restCarbs,
    trainingCarbs,
    deload,
  });

  return {
    protein,
    fat,
    carbs,
    kcal: calcKcalFromMacros(protein, fat, carbs),
  };
}
