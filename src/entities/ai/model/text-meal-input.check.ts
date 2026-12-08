import {
  MEAL_LOG_TEXT_MAX_CHARS,
  normalizeMealLogText,
} from "./text-meal-input";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(
  normalizeMealLogText("  овсянка   80 г  "),
  "овсянка 80 г",
  "collapses whitespace",
);
assertEqual(normalizeMealLogText("   "), null, "blank text");
assertEqual(
  normalizeMealLogText("а".repeat(MEAL_LOG_TEXT_MAX_CHARS + 1)),
  null,
  "over the character cap",
);
assertEqual(
  normalizeMealLogText("а".repeat(MEAL_LOG_TEXT_MAX_CHARS)),
  "а".repeat(MEAL_LOG_TEXT_MAX_CHARS),
  "cap itself is allowed",
);
