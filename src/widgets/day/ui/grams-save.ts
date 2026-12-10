import {
  daysUrl,
  isTempId,
  mealItemFromFood,
  mealItemFromLump,
  readCachedDay,
  withAddedItem,
  withDayOptimistic,
  withMovedItem,
  withRemovedItem,
  withReplacedItem,
  withUpdatedItemGrams,
  withUpdatedLump,
} from "@/entities/day";
import {
  readCachedTemplate,
  readMealItemPayload,
  readMealTemplateItemPayload,
  templateItemFromFood,
  withAddedTemplateItem,
  withReplacedTemplateItem,
  withTemplateItemGrams,
  withTemplateOptimistic,
} from "@/entities/food";
import type { DayType, Food, MealItem } from "@/entities/nutrition";
import { isMealType } from "@/entities/nutrition";
import { queueMutate } from "@/entities/sync";
import { forgetJson, patchJson, postJson } from "@/shared/api";

function invalidateFrequentGrams(foodId?: string | null): void {
  forgetJson("/api/foods/frequent-grams");
  if (foodId) {
    forgetJson(`/api/foods/${foodId}/portions`);
  }
}

export async function moveMealItemToMeal({
  date,
  item,
  mealId,
}: {
  date: string;
  item: MealItem;
  mealId: string;
}): Promise<void> {
  const current = readCachedDay(date);
  if (!current) {
    await patchJson(`/api/meal-items/${item.id}`, { mealId });
    return;
  }

  await withDayOptimistic(
    date,
    withMovedItem(current, item.id, mealId),
    async () => {
      const data = await queueMutate({
        method: "PATCH",
        url: `/api/meal-items/${item.id}`,
        body: { mealId },
        cacheUrls: [daysUrl(date)],
        clientIds: isTempId(item.id) ? [item.id] : undefined,
      });
      const saved = readMealItemPayload(data);
      const latest = readCachedDay(date);
      if (saved && latest) {
        return withMovedItem(latest, item.id, saved.meal_id);
      }
      return latest ?? "keep";
    },
  );
}

export async function saveMealItemGrams({
  date,
  item,
  grams,
}: {
  date: string;
  item: MealItem;
  grams: number;
}): Promise<void> {
  const current = readCachedDay(date);
  if (!current) {
    await patchJson(`/api/meal-items/${item.id}`, { grams });
    invalidateFrequentGrams(item.food_id);
    return;
  }

  await withDayOptimistic(
    date,
    withUpdatedItemGrams(current, item.id, grams),
    async () => {
      const data = await queueMutate({
        method: "PATCH",
        url: `/api/meal-items/${item.id}`,
        body: { grams },
        cacheUrls: [daysUrl(date)],
        clientIds: isTempId(item.id) ? [item.id] : undefined,
      });
      invalidateFrequentGrams(item.food_id);
      const saved = readMealItemPayload(data);
      const latest = readCachedDay(date);
      if (saved && latest) {
        const live = latest.meals
          .flatMap((meal) => meal.items)
          .find((row) => row.id === item.id);
        if (live == null || live.grams !== grams) {
          return latest;
        }
        return withReplacedItem(latest, item.id, saved);
      }
      return latest ?? "keep";
    },
  );
}

export async function addMealItemGrams({
  date,
  mealId,
  food,
  grams,
}: {
  date: string;
  mealId: string;
  food: Pick<
    Food,
    | "id"
    | "name"
    | "protein_per_100"
    | "fat_per_100"
    | "carbs_per_100"
    | "kcal_per_100"
  >;
  grams: number;
}): Promise<string | null> {
  const current = readCachedDay(date);
  if (!current) {
    const data = await postJson(`/api/meals/${mealId}/items`, {
      foodId: food.id,
      grams,
    });
    invalidateFrequentGrams(food.id);
    return readMealItemPayload(data)?.id ?? null;
  }

  const temp = mealItemFromFood({ mealId, food, grams });
  let savedId = temp.id;
  await withDayOptimistic(
    date,
    withAddedItem(current, mealId, temp),
    async () => {
      const data = await queueMutate({
        method: "POST",
        url: `/api/meals/${mealId}/items`,
        body: { foodId: food.id, grams },
        cacheUrls: [daysUrl(date)],
        clientIds: [temp.id],
      });
      invalidateFrequentGrams(food.id);
      const saved = readMealItemPayload(data);
      const latest = readCachedDay(date);
      if (saved && latest) {
        savedId = saved.id;
        return withReplacedItem(latest, temp.id, saved);
      }
      return latest ?? "keep";
    },
  );
  return savedId;
}

export async function removeMealItem({
  date,
  itemId,
}: {
  date: string;
  itemId: string;
}): Promise<void> {
  const current = readCachedDay(date);
  if (!current) {
    await queueMutate({
      method: "DELETE",
      url: `/api/meal-items/${itemId}`,
      body: null,
      cacheUrls: [daysUrl(date)],
      clientIds: isTempId(itemId) ? [itemId] : undefined,
    });
    return;
  }

  await withDayOptimistic(date, withRemovedItem(current, itemId), async () => {
    await queueMutate({
      method: "DELETE",
      url: `/api/meal-items/${itemId}`,
      body: null,
      cacheUrls: [daysUrl(date)],
      clientIds: isTempId(itemId) ? [itemId] : undefined,
    });
    return "keep";
  });
}

export async function addLumpMealItem({
  date,
  mealId,
  input,
}: {
  date: string;
  mealId: string;
  input: {
    name: string;
    protein: number;
    fat: number;
    carbs: number;
    kcal?: number;
  };
}): Promise<void> {
  const current = readCachedDay(date);
  if (!current) {
    await postJson(`/api/meals/${mealId}/items`, input);
    return;
  }

  const temp = mealItemFromLump(mealId, input);
  await withDayOptimistic(
    date,
    withAddedItem(current, mealId, temp),
    async () => {
      const data = await queueMutate({
        method: "POST",
        url: `/api/meals/${mealId}/items`,
        body: input,
        cacheUrls: [daysUrl(date)],
        clientIds: [temp.id],
      });
      const saved = readMealItemPayload(data);
      const latest = readCachedDay(date);
      if (saved && latest) {
        return withReplacedItem(latest, temp.id, saved);
      }
      return latest ?? "keep";
    },
  );
}

export async function saveLumpMealItem({
  date,
  itemId,
  input,
}: {
  date: string;
  itemId: string;
  input: {
    name: string;
    protein: number;
    fat: number;
    carbs: number;
    kcal?: number;
  };
}): Promise<void> {
  const current = readCachedDay(date);
  if (!current) {
    await patchJson(`/api/meal-items/${itemId}`, input);
    return;
  }

  await withDayOptimistic(
    date,
    withUpdatedLump(current, itemId, input),
    async () => {
      const data = await queueMutate({
        method: "PATCH",
        url: `/api/meal-items/${itemId}`,
        body: input,
        cacheUrls: [daysUrl(date)],
        clientIds: isTempId(itemId) ? [itemId] : undefined,
      });
      const saved = readMealItemPayload(data);
      const latest = readCachedDay(date);
      if (saved && latest) {
        return withReplacedItem(latest, itemId, saved);
      }
      return latest ?? "keep";
    },
  );
}

export async function addTemplateItemGrams(
  dayType: DayType,
  mealType: string,
  food: Food,
  grams: number,
): Promise<void> {
  const template = readCachedTemplate(dayType);
  if (!template || !isMealType(mealType)) {
    await postJson(`/api/meal-templates/${dayType}/items`, {
      mealType,
      foodId: food.id,
      grams,
    });
    return;
  }

  const temp = templateItemFromFood({ template, mealType, food, grams });
  await withTemplateOptimistic(
    dayType,
    withAddedTemplateItem(template, temp),
    async () => {
      const data = await postJson(`/api/meal-templates/${dayType}/items`, {
        mealType,
        foodId: food.id,
        grams,
      });
      const saved = readMealTemplateItemPayload(data);
      const latest = readCachedTemplate(dayType);
      if (saved && latest) {
        return withReplacedTemplateItem(latest, temp.id, saved);
      }
      return latest ?? "keep";
    },
  );
}

export async function saveTemplateItemGrams(
  dayType: DayType,
  itemId: string,
  grams: number,
): Promise<void> {
  const template = readCachedTemplate(dayType);
  if (!template) {
    await patchJson(`/api/meal-template-items/${itemId}`, { grams });
    return;
  }

  await withTemplateOptimistic(
    dayType,
    withTemplateItemGrams(template, itemId, grams),
    async () => {
      await patchJson(`/api/meal-template-items/${itemId}`, { grams });
      return "keep";
    },
  );
}
