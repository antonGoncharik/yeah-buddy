import { packFoodSchema, packMealLineSchema } from "./payload";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const food = {
  name: " Творог ",
  brand: null,
  state: "as_is",
  protein_per_100: 18,
  fat_per_100: 5,
  carbs_per_100: 3,
  kcal_per_100: 120,
  default_portion_g: 200,
  default_portion_label: null,
  is_favorite: false,
};

assertEqual(
  packFoodSchema.safeParse({ ...food, name: "  " }).success,
  false,
  "a blank food name fails",
);
assertEqual(
  packFoodSchema.safeParse({ ...food, protein_per_100: -1 }).success,
  false,
  "negative protein fails",
);
const parsed = packFoodSchema.safeParse(food);
assertEqual(parsed.success, true, "a pack food is accepted");
assertEqual(
  parsed.success ? parsed.data.name : null,
  "Творог",
  "the food name is trimmed",
);

assertEqual(
  packMealLineSchema.safeParse({
    food_name: "Творог",
    food_state: "as_is",
    protein_per_100: 18,
    fat_per_100: 5,
    carbs_per_100: 3,
    grams: 0,
  }).success,
  false,
  "a zero portion fails",
);

console.log("share payload ok");
