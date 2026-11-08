import type { PlateDraftItem } from "@/entities/ai/@x/meal-chat";
import { toCommitItem } from "@/entities/ai/@x/meal-chat";
import {
  commitPlateItems,
  plateCommitSchema,
} from "@/entities/ai/@x/meal-chat/index.server";

import type { MealItem } from "@/entities/nutrition/@x/meal-chat";

export function plateDraftReadyToCommit(
  items: PlateDraftItem[],
): PlateDraftItem[] | null {
  const mapped = items.map((item) => toCommitItem(item));
  const parsed = plateCommitSchema.safeParse({ items: mapped });
  if (!parsed.success) {
    return null;
  }
  return items;
}

export async function commitPlateDraft(
  userId: string,
  mealId: string,
  items: PlateDraftItem[],
): Promise<MealItem[] | null> {
  const ready = plateDraftReadyToCommit(items);
  if (!ready) {
    return null;
  }

  const mapped = ready.map((item) => toCommitItem(item));
  const parsed = plateCommitSchema.parse({ items: mapped, logVia: "chat" });
  return commitPlateItems(userId, mealId, parsed);
}
