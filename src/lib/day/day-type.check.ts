import { shouldReplaceMealsOnTypeChange } from "@/lib/day/day-type";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  if (actual !== expected) {
    throw new Error(
      `${label}: got ${String(actual)}, expected ${String(expected)}`,
    );
  }
}

assertEqual(
  shouldReplaceMealsOnTypeChange({
    replaceMeals: false,
    mealsMatchTemplate: true,
  }),
  false,
  "only goals keeps the logged food",
);
assertEqual(
  shouldReplaceMealsOnTypeChange({
    replaceMeals: true,
    mealsMatchTemplate: true,
  }),
  true,
  "template confirm swaps matching food",
);
assertEqual(
  shouldReplaceMealsOnTypeChange({
    replaceMeals: true,
    mealsMatchTemplate: false,
  }),
  false,
  "custom food is not wiped",
);
assertEqual(
  shouldReplaceMealsOnTypeChange({ mealsMatchTemplate: true }),
  true,
  "omitted flag still swaps a matching day",
);

console.log("day type ok");
