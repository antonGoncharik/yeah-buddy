import { mapNamedMeal, namedMealsOfType } from "./map";
import {
  NAMED_MEAL_NAME_MAX,
  namedMealApplySchema,
  namedMealSaveSchema,
} from "./schema";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(
  namedMealSaveSchema.safeParse({ name: "   ", mealId: "m" }).success,
  false,
  "blank name",
);
assertEqual(
  namedMealSaveSchema.safeParse({
    name: "а".repeat(NAMED_MEAL_NAME_MAX + 1),
    mealId: "m",
  }).success,
  false,
  "41 letters is too long",
);
const saved = namedMealSaveSchema.safeParse({
  name: "  Обед  ",
  mealId: " meal ",
});
assertEqual(
  saved.success ? saved.data.name : null,
  "Обед",
  "the name is trimmed",
);
assertEqual(
  saved.success ? saved.data.mealId : null,
  "meal",
  "the meal id is trimmed",
);

const applied = namedMealApplySchema.safeParse({
  namedMealId: " n ",
  replace: true,
});
assertEqual(
  applied.success ? applied.data.namedMealId : null,
  "n",
  "apply id is trimmed",
);
assertEqual(
  applied.success ? applied.data.replace : null,
  true,
  "replace stays",
);

const meal = mapNamedMeal({
  id: "n1",
  user_id: "u",
  name: "Обед",
  meal_type: "nope",
  created_at: "",
  updated_at: "",
});
assertEqual(meal.meal_type, "breakfast", "an unknown meal type is breakfast");
assertEqual(
  namedMealsOfType(
    [
      { id: "n1", name: "Обед", meal_type: "lunch" },
      { id: "n2", name: "Ужин", meal_type: "dinner" },
    ],
    "lunch",
  ).map((row) => row.id),
  ["n1"],
  "only the asked meal type",
);

console.log("named meal ok");
