import { pickNextTemplate, templateAfter } from "./rotation-pick";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const days = [{ id: "a" }, { id: "b" }, { id: "c" }];
assertEqual(pickNextTemplate([], [], null), null, "no program");
assertEqual(templateAfter(days, null)?.id, "a", "first day");
assertEqual(templateAfter(days, "b")?.id, "c", "next day");
assertEqual(templateAfter(days, "c")?.id, "a", "wraps");
assertEqual(
  templateAfter(days, "missing")?.id,
  "a",
  "unknown last day restarts",
);
assertEqual(pickNextTemplate(days, ["b"], "a")?.id, "c", "skips b");
assertEqual(
  pickNextTemplate(days, ["a", "b", "c"], "a")?.id,
  "a",
  "all skipped falls back",
);
