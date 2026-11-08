import type { PlateDraftItem } from "@/entities/ai/@x/meal-chat";
import type { MealType } from "@/entities/nutrition/@x/meal-chat";
import { getMealLabel } from "@/entities/nutrition/@x/meal-chat";

export function formatMealChatHeader(mealType: MealType, date: string): string {
  return `${getMealLabel(mealType)} · ${date}`;
}

export function formatMealChatItems(items: PlateDraftItem[]): string {
  return items
    .map((item) => {
      if (item.kind === "food") {
        return `· ${item.name} ${item.grams} г`;
      }
      return `· ${item.name}`;
    })
    .join("\n");
}
