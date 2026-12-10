import { addedMealDoneLabel } from "./added-meal-label";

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

console.log("added meal label ok");
