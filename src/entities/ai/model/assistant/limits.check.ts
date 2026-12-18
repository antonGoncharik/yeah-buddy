import {
  ASSISTANT_ANSWER_MAX,
  ASSISTANT_DIARY_DAYS,
  ASSISTANT_HISTORY_TURNS,
  ASSISTANT_MESSAGE_MAX,
} from "./limits";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(ASSISTANT_MESSAGE_MAX, 2000, "message cap");
assertEqual(ASSISTANT_ANSWER_MAX, 8000, "answer cap");
assertEqual(ASSISTANT_HISTORY_TURNS, 8, "history turns");
assertEqual(ASSISTANT_DIARY_DAYS, 180, "diary window");
