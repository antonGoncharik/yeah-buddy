import type { DayWithMeals } from "@/entities/day/@x/meal-chat";
import {
  DayConflictError,
  PastDayLockedError,
  pickQuickLogMealId,
} from "@/entities/day/@x/meal-chat";
import {
  assertUserDayWritable,
  createDayFromTemplate,
  getDayByDate,
} from "@/entities/day/@x/meal-chat/index.server";

import type { MealType } from "@/entities/nutrition/@x/meal-chat";
import { isMealVisible } from "@/entities/nutrition/@x/meal-chat";
import { localClock } from "@/shared/lib/calendar";

export async function resolveMealChatTarget(
  userId: string,
  timeZone: string,
  now = new Date(),
): Promise<
  | { ok: true; date: string; mealId: string; mealType: MealType }
  | { ok: false; reason: "locked" | "no_meal" }
> {
  const { date, hour } = localClock(now, timeZone);

  try {
    await assertUserDayWritable(userId, date);
  } catch (error) {
    if (error instanceof PastDayLockedError) {
      return { ok: false, reason: "locked" };
    }
    throw error;
  }

  const day = await ensureDay(userId, date);
  const visible = day.meals.filter((meal) =>
    isMealVisible(meal.meal_type, day.is_training_day),
  );
  const mealId = pickQuickLogMealId(visible, now, hour);
  if (!mealId) {
    return { ok: false, reason: "no_meal" };
  }

  const meal = visible.find((entry) => entry.id === mealId);
  if (!meal) {
    return { ok: false, reason: "no_meal" };
  }

  return { ok: true, date, mealId, mealType: meal.meal_type };
}

async function ensureDay(userId: string, date: string): Promise<DayWithMeals> {
  const existing = await getDayByDate(userId, date);
  if (existing) {
    return existing;
  }

  try {
    return await createDayFromTemplate(userId, date, "rest");
  } catch (error) {
    if (error instanceof DayConflictError) {
      const raced = await getDayByDate(userId, date);
      if (raced) {
        return raced;
      }
    }
    throw error;
  }
}
