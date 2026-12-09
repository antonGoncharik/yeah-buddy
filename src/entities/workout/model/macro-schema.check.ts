import { confirmTransitionSchema, createMacroSchema } from "./macro-schema";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const exerciseId = "11111111-1111-4111-8111-111111111111";
const maxes = [{ exercise_id: exerciseId, max_weight: 100 }];

assertEqual(
  createMacroSchema.safeParse({
    start_date: "2026-02-31",
    maxes,
  }).success,
  false,
  "31 February is not a start date",
);
const created = createMacroSchema.safeParse({
  start_date: "2026-09-01",
  note: "   ",
  maxes,
});
assertEqual(created.success, true, "a real start date is accepted");
assertEqual(
  created.success ? created.data.note : "fail",
  null,
  "a blank note is null",
);
assertEqual(
  createMacroSchema.safeParse({ start_date: "2026-09-01", maxes: [] }).success,
  false,
  "a cycle needs one max",
);
assertEqual(
  confirmTransitionSchema.safeParse({
    end_date: "2026-10-01",
    maxes: [{ exercise_id: exerciseId, max_weight: 0 }],
  }).success,
  false,
  "a zero max fails",
);

console.log("macro schema ok");
