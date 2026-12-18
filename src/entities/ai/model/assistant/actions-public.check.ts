import {
  assistantActionId,
  assistantFoodQuery,
  assistantHistoryDays,
  parseProposedAction,
  readModelActions,
  readModelActionsFromAnswer,
  templateFoodCardCopy,
  templateGramsCardCopy,
  workoutSetCardCopy,
  workoutTemplateCardCopy,
} from "./actions-public";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const foodId = "11111111-1111-4111-8111-111111111111";
const itemId = "22222222-2222-4222-8222-222222222222";
const templateId = "33333333-3333-4333-8333-333333333333";
const exerciseId = "44444444-4444-4444-8444-444444444444";

const templateFood = parseProposedAction({
  kind: "add_template_food",
  day_type: "training",
  meal_type: "lunch",
  food_id: foodId,
  grams: 150.4,
});
assertEqual(
  templateFood,
  {
    kind: "add_template_food",
    day_type: "training",
    meal_type: "lunch",
    food_id: foodId,
    grams: 150,
  },
  "template food grams round",
);

assertEqual(
  parseProposedAction({
    kind: "set_template_grams",
    item_id: itemId,
    grams: 80,
  }),
  { kind: "set_template_grams", item_id: itemId, grams: 80 },
  "template grams stay",
);
assertEqual(
  parseProposedAction({
    kind: "set_template_grams",
    item_id: itemId,
    grams: 0,
  }),
  null,
  "zero grams are dropped",
);
assertEqual(
  parseProposedAction({
    kind: "set_template_grams",
    item_id: itemId,
    grams: 1501,
  }),
  null,
  "grams above 1500 are dropped",
);

assertEqual(
  parseProposedAction({ kind: "add_workout_set", exercise_id: exerciseId }),
  { kind: "add_workout_set", exercise_id: exerciseId },
  "one extra work set",
);
assertEqual(
  parseProposedAction({
    kind: "set_workout_sets",
    template_id: templateId,
    exercise_id: exerciseId,
    sets: 3.6,
    reps: 4.2,
  }),
  {
    kind: "set_workout_sets",
    template_id: templateId,
    exercise_id: exerciseId,
    sets: 4,
    reps: 4,
  },
  "workout counts round",
);
assertEqual(
  parseProposedAction({
    kind: "set_workout_sets",
    template_id: templateId,
    exercise_id: exerciseId,
    sets: 13,
    reps: 5,
  }),
  null,
  "more than 12 sets are dropped",
);

const logged = {
  kind: "log_food" as const,
  date: "2026-12-08",
  meal_type: "dinner" as const,
  food_id: foodId,
  grams: 100,
};
const six = readModelActions([
  logged,
  logged,
  logged,
  logged,
  logged,
  logged,
  logged,
  { kind: "nope" },
]);
assertEqual(six.length, 6, "six candidates, the seventh is left for later");

const fromProse = readModelActionsFromAnswer(
  `вот так:\n{"answer":"ок","actions":[${JSON.stringify(logged)}]}`,
);
assertEqual(fromProse, [logged], "actions come out of a prose answer");
assertEqual(
  readModelActionsFromAnswer("не json"),
  [],
  "prose without json is empty",
);
assertEqual(
  readModelActionsFromAnswer('{"answer":"ок"}'),
  [],
  "an answer without actions is empty",
);

assertEqual(
  assistantActionId(logged),
  assistantActionId(logged),
  "the same action keeps its id",
);
assertEqual(
  assistantActionId(logged) === assistantActionId({ ...logged, grams: 120 }),
  false,
  "a different portion is a different id",
);

assertEqual(assistantHistoryDays(21), 14, "21 days stays a short window");
assertEqual(assistantHistoryDays(22), 30, "22 days is a month");
assertEqual(assistantHistoryDays(59), 30, "59 days is still a month");
assertEqual(assistantHistoryDays(60), 90, "60 days is a quarter");
assertEqual(assistantHistoryDays(120), 180, "120 days is half a year");
assertEqual(assistantHistoryDays(180), 180, "exact half year stays");
assertEqual(assistantHistoryDays(Number.NaN), 14, "a blank window is 14 days");

const longQuery = `${"творог".repeat(20)}!`;
assertEqual(
  assistantFoodQuery(longQuery)?.length,
  80,
  "a food query stops at 80",
);

const templateCard = templateFoodCardCopy({
  grams: 150,
  name: "Рис",
  mealLabel: "Обед",
  dayLabel: "тренировки",
});
assertEqual(
  templateCard.title,
  "150 г Рис в обед",
  "template card lowercases the meal",
);
assertEqual(
  templateCard.detail,
  "Шаблон тренировки. Само не запишется.",
  "template card does not write itself",
);

const gramsCard = templateGramsCardCopy({
  grams: 80,
  name: "Рис",
  mealLabel: "Обед",
  dayLabel: "Тренировка",
  previousGrams: 120,
});
assertEqual(
  gramsCard.title,
  "Рис в шаблоне: 80 г",
  "grams card names the new portion",
);
assertEqual(
  gramsCard.detail.includes("Было 120 г") &&
    gramsCard.detail.includes("Само не запишется."),
  true,
  "grams card shows the previous portion",
);

assertEqual(
  workoutSetCardCopy("Жим").title,
  "Ещё один рабочий подход: Жим",
  "workout card names the exercise",
);
assertEqual(
  workoutTemplateCardCopy({
    templateName: "Жим",
    exerciseName: "Жим лёжа",
    sets: 4,
    reps: 6,
    previousSets: 3,
    previousReps: 5,
  }).detail,
  "Сейчас 3×5. Само не запишется.",
  "template workout card shows the current plan",
);

console.log("assistant actions ok");
