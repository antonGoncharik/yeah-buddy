import { addedMealDoneLabel, mealAddedLine } from "./added-meal-label";

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  if (actual !== expected) {
    throw new Error(
      `${label}: got ${String(actual)}, expected ${String(expected)}`,
    );
  }
}

assertEqual(
  addedMealDoneLabel(1, 120),
  "Готово · добавлен 1 (+120 ккал)",
  "one portion",
);
assertEqual(
  addedMealDoneLabel(2, 410),
  "Готово · добавлено 2 (+410 ккал)",
  "two portions",
);
assertEqual(
  addedMealDoneLabel(11, 80),
  "Готово · добавлено 11 (+80 ккал)",
  "eleven",
);
assertEqual(
  addedMealDoneLabel(21, 80),
  "Готово · добавлен 21 (+80 ккал)",
  "twenty one",
);

assertEqual(mealAddedLine(["Творог"], 150), "Творог · 150 г", "one food");
assertEqual(
  mealAddedLine(["Овсянка", "Яйцо", "Банан"]),
  "Овсянка и ещё 2",
  "several foods",
);
assertEqual(mealAddedLine(["  "]), "Добавлено", "blank name");
assertEqual(mealAddedLine(["Курица"]), "Курица", "name without grams");

console.log("added meal label ok");
