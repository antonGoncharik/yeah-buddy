import {
  defaultMacroGoals,
  formatGrams,
  macroGoalsFromProtein,
  reconcileKcalWithMacros,
  sumMealItems,
  sumMeals,
} from "./macros";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(defaultMacroGoals("rest").kcal, 1910, "rest kcal from 4/4/9");
assertEqual(
  defaultMacroGoals("training").carbs,
  250,
  "training keeps extra carbs",
);
assertEqual(defaultMacroGoals("training").kcal, 2110, "training kcal");

const fromProtein = macroGoalsFromProtein(150, {
  rest_fat: 60,
  rest_carbs: 180,
  training_fat: 60,
  training_carbs: 220,
});
assertEqual(fromProtein.rest.protein, 150, "protein is shared");
assertEqual(
  fromProtein.rest.kcal,
  150 * 4 + 60 * 9 + 180 * 4,
  "rest kcal follows the fields",
);
assertEqual(
  fromProtein.training.kcal,
  150 * 4 + 60 * 9 + 220 * 4,
  "training kcal follows the fields",
);

assertEqual(
  reconcileKcalWithMacros(10, 0, 0, 100),
  40,
  "a wild label kcal loses to 4/4/9",
);
assertEqual(
  reconcileKcalWithMacros(10, 0, 0, 42),
  42,
  "a close label kcal stays",
);
assertEqual(
  reconcileKcalWithMacros(0, 0, 0, -5),
  0,
  "no macros and a negative kcal is zero",
);
assertEqual(
  reconcileKcalWithMacros(0, 0, 0, 80),
  80,
  "a lone label kcal stays",
);

assertEqual(
  sumMeals([
    { items: [{ protein: 10, fat: 1, carbs: 2, kcal: 50 }] },
    {
      items: [
        { protein: 5, fat: 1, carbs: 1, kcal: 20 },
        { protein: 5, fat: 0, carbs: 0, kcal: 20 },
      ],
    },
  ]),
  sumMealItems([
    { protein: 10, fat: 1, carbs: 2, kcal: 50 },
    { protein: 10, fat: 1, carbs: 1, kcal: 40 },
  ]),
  "meals sum their items",
);

const grams = formatGrams(80);
assertEqual(
  grams.includes(",0") || grams.includes(".0"),
  false,
  "whole grams stay whole",
);

console.log("macros ok");
