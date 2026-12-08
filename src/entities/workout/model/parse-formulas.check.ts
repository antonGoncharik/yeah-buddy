import {
  parseFormulas,
  parseSkipTemplateIds,
  parseTrainingWeekdays,
} from "./parse-formulas";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const fallback = parseFormulas("nope");
assertEqual(
  fallback.dynamic.base.work.length > 0,
  true,
  "junk formulas fall back to a work plan",
);
assertEqual(
  Array.isArray(fallback.cycle),
  true,
  "the fallback still has a cycle list",
);

const id = "11111111-1111-4111-8111-111111111111";
assertEqual(
  parseSkipTemplateIds({ skip_template_ids: [id, "bench", id] }),
  [id],
  "only unique template uuids stay",
);
assertEqual(parseSkipTemplateIds({}), [], "no skip list is empty");
assertEqual(
  parseTrainingWeekdays({ training_weekdays: [3, "1", 1, 0, 8, 7] }),
  [1, 3, 7],
  "weekdays are unique, sorted, and inside 1–7",
);
assertEqual(parseTrainingWeekdays({}), [], "no weekdays");

console.log("parse formulas ok");
