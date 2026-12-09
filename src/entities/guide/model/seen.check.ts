import { isTipDismissed, parseGuideSeen, withDismissedTip } from "./seen";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(parseGuideSeen("not json").dismissed, [], "broken json is unseen");
assertEqual(
  parseGuideSeen('{"dismissed":["today","today","nope","body"]}').dismissed,
  ["today", "body"],
  "unknown and repeated tips drop",
);
assertEqual(
  parseGuideSeen({ dismissed: "today" }).dismissed,
  [],
  "a string list is unseen",
);

const once = withDismissedTip({ dismissed: ["today"] }, "today");
assertEqual(once.dismissed, ["today"], "dismissing twice keeps one");
const next = withDismissedTip(once, "day-type");
assertEqual(next.dismissed, ["today", "day-type"], "a new tip is appended");
assertEqual(isTipDismissed(next, "day-type"), true, "the new tip is dismissed");
assertEqual(isTipDismissed(next, "workouts"), false, "an open tip stays open");

console.log("guide seen ok");
