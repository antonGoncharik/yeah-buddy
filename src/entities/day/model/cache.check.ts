import type { Food } from "@/entities/nutrition/@x/day";
import { readCachedDay, rememberDay, writeCachedDay } from "./cache";
import {
  mealItemFromFood,
  placeholderDay,
  withAddedItem,
  withUpdatedItemGrams,
} from "./optimistic";

function assert(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(label);
  }
}

const food: Food = {
  id: "oats",
  user_id: "u",
  name: "Овсянка",
  brand: null,
  state: "dry",
  protein_per_100: 10,
  fat_per_100: 6,
  carbs_per_100: 60,
  kcal_per_100: 334,
  default_portion_g: 50,
  default_portion_label: null,
  yield_from_g: null,
  yield_to_g: null,
  is_favorite: false,
  barcode: null,
  notes: null,
  created_at: "2026-09-09T08:00:00.000Z",
  updated_at: "2026-09-09T08:00:00.000Z",
};

const date = "2026-12-06";
const base = placeholderDay(date, "rest", {
  protein: 140,
  fat: 70,
  carbs: 250,
  kcal: 2190,
});
const breakfast = base.meals.find((meal) => meal.meal_type === "breakfast");
if (!breakfast) {
  throw new Error("breakfast missing");
}

const withItem = withAddedItem(
  base,
  breakfast.id,
  mealItemFromFood({ mealId: breakfast.id, food, grams: 50 }),
);
const held = rememberDay(date, withItem);
const lunch = held?.meals.find((meal) => meal.meal_type === "lunch");
const item = held?.meals.find((meal) => meal.meal_type === "breakfast")
  ?.items[0];
if (!held || !lunch || !item) {
  throw new Error("day missing");
}

const edited = withUpdatedItemGrams(held, item.id, 80);
writeCachedDay(date, edited);
const stored = readCachedDay(date);

assert(stored === edited, "gram edit keeps the day object in the cache");
assert(
  stored?.meals.find((meal) => meal.meal_type === "lunch") === lunch,
  "gram edit keeps the other meal the screen already shows",
);
