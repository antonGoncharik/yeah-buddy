import type { PlateDraftItem, PlateRow } from "@/entities/ai";
import { commitItemsFromRows, toCommitItem } from "@/entities/ai";
import {
  daysUrl,
  mealItemFromFood,
  mealItemFromLump,
  readCachedDay,
  withAddedItems,
  withDayOptimistic,
  withReplacedItems,
} from "@/entities/day";
import { readMealItemsPayload } from "@/entities/food";
import type { FoodLogMethod } from "@/entities/growth/analytics";
import type { MealItem } from "@/entities/nutrition";
import { queueMutate } from "@/entities/sync";
import { postJson } from "@/shared/api";

export async function persistPlateRows({
  date,
  mealId,
  rows,
  logVia = "plate",
}: {
  date: string;
  mealId: string;
  rows: PlateRow[];
  logVia?: Extract<FoodLogMethod, "plate" | "dictate" | "text" | "chat">;
}): Promise<{ ok: true; itemIds: string[] } | { ok: false; message: string }> {
  const prepared = commitItemsFromRows(rows);
  if (!prepared.ok) {
    return { ok: false, message: prepared.message };
  }

  const body = {
    items: prepared.items.map(toCommitItem),
    logVia,
  };

  const current = readCachedDay(date);
  if (current) {
    const temps = prepared.items.map((item) =>
      plateItemFromDraft(mealId, item),
    );
    let itemIds = temps.map((item) => item.id);
    await withDayOptimistic(
      date,
      withAddedItems(current, mealId, temps),
      async () => {
        const data = await queueMutate({
          method: "POST",
          url: `/api/meals/${mealId}/plate`,
          body,
          cacheUrls: [daysUrl(date)],
          clientIds: temps.map((item) => item.id),
        });
        const saved = readMealItemsPayload(data);
        if (saved.length > 0) {
          itemIds = saved.map((item) => item.id);
        }
        const latest = readCachedDay(date);
        if (latest && saved.length === temps.length) {
          const replacements = new Map<string, MealItem>();
          temps.forEach((temp, index) => {
            const next = saved[index];
            if (next) {
              replacements.set(temp.id, next);
            }
          });
          return withReplacedItems(latest, replacements);
        }
        return latest ?? "keep";
      },
    );
    return { ok: true, itemIds };
  }

  const data = await postJson(`/api/meals/${mealId}/plate`, body);
  return {
    ok: true,
    itemIds: readMealItemsPayload(data).map((item) => item.id),
  };
}

function plateItemFromDraft(mealId: string, item: PlateDraftItem): MealItem {
  if (item.kind === "lump") {
    return mealItemFromLump(mealId, item);
  }
  return mealItemFromFood({
    mealId,
    food: {
      id: item.foodId,
      name: item.name,
      protein_per_100: item.protein_per_100,
      fat_per_100: item.fat_per_100,
      carbs_per_100: item.carbs_per_100,
      kcal_per_100: item.kcal_per_100,
    },
    grams: item.grams,
  });
}
