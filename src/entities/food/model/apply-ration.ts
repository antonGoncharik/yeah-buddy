import type { MealTemplateDetail } from "@/entities/nutrition/@x/food";
import { getUserSettings } from "@/entities/user/@x/food/index.server";

import { foodNameKey } from "./dedupe-foods";
import { replaceMealTemplateItems } from "./meal-templates";
import {
  fitRationDay,
  macroGoalsFromSettings,
  RationFoodMissingError,
  type RationId,
  rationById,
} from "./ration";
import { ensureInitialData } from "./seed";
import { listFoods } from "./store";

export async function applyRation(
  userId: string,
  id: RationId,
): Promise<MealTemplateDetail[]> {
  const preset = rationById(id);
  if (!preset) {
    throw new RationFoodMissingError();
  }

  await ensureInitialData(userId);
  const settings = await getUserSettings(userId);
  if (!settings) {
    throw new Error("Настройки не нашлись.");
  }

  const foods = await listFoods(userId);
  const goals = macroGoalsFromSettings(settings);
  const updated: MealTemplateDetail[] = [];

  for (const day of preset.days) {
    const target = day.dayType === "training" ? goals.training : goals.rest;
    const fitted = fitRationDay(day.dayType, day.items, foods, target);
    const items = fitted.items.map((line) => {
      const food = foods.find(
        (entry) => foodNameKey(entry.name) === foodNameKey(line.foodName),
      );
      if (!food) {
        throw new RationFoodMissingError(line.foodName);
      }
      return {
        mealType: line.mealType,
        foodId: food.id,
        grams: line.grams,
      };
    });
    updated.push(await replaceMealTemplateItems(userId, day.dayType, items));
  }

  return updated;
}
