import type { MealItem, MealType } from "@/entities/nutrition/@x/day";
import type { DayWithMeals } from "./map";
import {
  factFromDay,
  hiddenMealKcalFromDay,
  remainingFromDay,
  visibleMealsFromDay,
} from "./today-derived";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

function item(kcal: number, protein: number): MealItem {
  return {
    id: `item-${kcal}`,
    user_id: "u",
    meal_id: "m",
    food_id: "oats",
    name_snapshot: "Овсянка",
    grams: 100,
    protein,
    fat: 1,
    carbs: 2,
    kcal,
    per_100_snapshot: { protein: 0, fat: 0, carbs: 0, kcal: 0 },
    created_at: "",
    updated_at: "",
  };
}

function meal(
  mealType: MealType,
  items: MealItem[],
): DayWithMeals["meals"][number] {
  return {
    id: mealType,
    user_id: "u",
    day_id: "d",
    meal_type: mealType,
    sort_order: 0,
    created_at: "",
    items,
  };
}

function day(meals: DayWithMeals["meals"], training: boolean): DayWithMeals {
  return {
    id: "d",
    user_id: "u",
    date: "2026-09-11",
    is_training_day: training,
    target_protein: 150,
    target_fat: 60,
    target_carbs: 200,
    target_kcal: 2200,
    body_weight: null,
    waist_cm: null,
    notes: null,
    caught_up: false,
    created_at: "",
    updated_at: "",
    meals,
  };
}

const rest = day(
  [
    meal("dinner", [item(400, 30)]),
    meal("breakfast", []),
    meal("pre_workout", [item(150, 10)]),
  ],
  false,
);

assertEqual(
  visibleMealsFromDay(rest).map((meal) => meal.meal_type),
  ["breakfast", "pre_workout", "dinner"],
  "empty breakfast stays, and a filled pre-workout stays even on a rest day",
);
assertEqual(
  factFromDay(rest),
  { protein: 40, fat: 2, carbs: 4, kcal: 550 },
  "facts add up",
);
assertEqual(
  hiddenMealKcalFromDay(rest),
  0,
  "a filled meal is on screen, so nothing is hidden",
);
assertEqual(
  factFromDay(null),
  { protein: 0, fat: 0, carbs: 0, kcal: 0 },
  "no day is zero",
);
assertEqual(
  remainingFromDay(null, []).mealTypes.size,
  0,
  "no day has nothing left",
);

const training = day([meal("snack", []), meal("lunch", [])], true);
assertEqual(
  visibleMealsFromDay(training).map((meal) => meal.meal_type),
  ["lunch"],
  "a snack hides on a training day",
);

const left = remainingFromDay(day([], false), [
  { foodId: "oats", name: "Овсянка", grams: 80, mealType: "breakfast" },
]);
assertEqual(
  [...left.mealTypes],
  ["breakfast"],
  "an unlogged breakfast is still left",
);

console.log("today derived ok");
