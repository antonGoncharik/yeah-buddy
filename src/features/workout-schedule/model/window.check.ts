import { scheduleMutationSchema } from "./window";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(
  scheduleMutationSchema.safeParse({
    action: "set_weekdays",
    training_weekdays: [0],
  }).success,
  false,
  "weekday 0",
);
assertEqual(
  scheduleMutationSchema.safeParse({
    action: "set_weekdays",
    training_weekdays: [8],
  }).success,
  false,
  "weekday 8",
);
assertEqual(
  scheduleMutationSchema.safeParse({
    action: "set_weekdays",
    training_weekdays: [1, 2, 3, 4, 5, 6, 7],
  }).success,
  true,
  "Monday through Sunday",
);
assertEqual(
  scheduleMutationSchema.safeParse({
    action: "set_weekdays",
    training_weekdays: [1, 2, 3, 4, 5, 6, 7, 1],
  }).success,
  false,
  "eight weekdays",
);

const templateId = "11111111-1111-4111-8111-111111111111";
assertEqual(
  scheduleMutationSchema.safeParse({
    action: "set_day",
    date: "2026-09-11",
    state: "training",
    template_id: templateId,
  }).success,
  true,
  "set a training day",
);
assertEqual(
  scheduleMutationSchema.safeParse({ action: "clear_day", date: "2026-09-11" })
    .success,
  true,
  "clear a day",
);
assertEqual(
  scheduleMutationSchema.safeParse({
    action: "postpone",
    from_date: "2026-09-11",
    to_date: "2026-09-12",
    template_id: null,
  }).success,
  true,
  "postpone a day",
);
assertEqual(
  scheduleMutationSchema.safeParse({ action: "drop", date: "2026-09-11" })
    .success,
  false,
  "an unknown action drops",
);

console.log("schedule window ok");
