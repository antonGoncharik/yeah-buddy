import type { Food } from "@/entities/nutrition/@x/food";
import { quickAddGrams } from "./quick-add";

/** Recent first, then favorites; only foods that log in one tap. */
export function frequentQuickAddFoods(
  recent: ReadonlyArray<Food>,
  favorites: ReadonlyArray<Food>,
  limit = 10,
): Food[] {
  const seen = new Set<string>();
  const out: Food[] = [];

  for (const food of [...recent, ...favorites]) {
    if (seen.has(food.id)) {
      continue;
    }
    if (quickAddGrams(food) == null) {
      continue;
    }
    seen.add(food.id);
    out.push(food);
    if (out.length >= limit) {
      break;
    }
  }

  return out;
}
