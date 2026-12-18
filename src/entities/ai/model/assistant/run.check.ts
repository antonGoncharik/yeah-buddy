import { ReviewError } from "../errors";
import {
  assistantFoodQuery,
  assistantHistoryDays,
  logFoodCardCopy,
  parseProposedAction,
  readModelActions,
} from "./actions-public";
import { runAssistant } from "./run";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

function assert(condition: boolean, label: string) {
  if (!condition) {
    throw new Error(label);
  }
}

export default (async () => {
  assertEqual(assistantHistoryDays("месяц"), 14, "unknown window is 14 days");
  assertEqual(assistantHistoryDays(30), 30, "exact window stays");
  assertEqual(assistantHistoryDays(80), 90, "long window is 90 days");
  assertEqual(assistantHistoryDays(180), 180, "half year stays");
  assertEqual(assistantFoodQuery(" т "), null, "food query needs two letters");
  assertEqual(
    assistantFoodQuery(" творог "),
    "творог",
    "food query is trimmed",
  );
  assertEqual(
    parseProposedAction({ kind: "log_food", grams: 200.4 }),
    null,
    "log without a food id is dropped",
  );
  const foodId = "11111111-1111-4111-8111-111111111111";
  const proposed = readModelActions([
    {
      kind: "log_food",
      date: "2026-12-08",
      meal_type: "dinner",
      food_id: foodId,
      grams: 199.6,
    },
    { kind: "nope" },
  ]);
  assertEqual(
    proposed,
    [
      {
        kind: "log_food",
        date: "2026-12-08",
        meal_type: "dinner",
        food_id: foodId,
        grams: 200,
      },
    ],
    "grams round and unknown kinds drop",
  );
  assertEqual(
    logFoodCardCopy({ grams: 200, name: "Творог", mealLabel: "Ужин" }).title,
    "200 г Творог в ужин",
    "diary card names the portion",
  );
  assertEqual(
    logFoodCardCopy({ grams: 200, name: "Творог", mealLabel: "Ужин" })
      .confirmLabel,
    "Записать",
    "diary card asks to confirm",
  );

  try {
    await runAssistant("user-1", "а");
    throw new Error("short question should fail");
  } catch (error) {
    assert(
      error instanceof ReviewError && error.code === "EMPTY",
      "short question is empty",
    );
  }

  const previous = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    await runAssistant("user-1", "Сколько белка осталось?");
    throw new Error("missing key should fail");
  } catch (error) {
    assert(
      error instanceof ReviewError && error.code === "NO_KEY",
      "missing key does not spend a slot",
    );
  } finally {
    if (previous == null) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = previous;
    }
  }

  console.log("assistant ok");
})();
