import { WORKOUT_TEMPLATE_EMPTY } from "@/shared/lib/core";
import {
  createSessionSchema,
  SessionLockedError,
  TemplateEmptyError,
} from "./session-errors";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const templateId = "11111111-1111-4111-8111-111111111111";

assertEqual(
  new SessionLockedError().message,
  "Сделанную тренировку нельзя убрать.",
  "a finished session stays",
);
assertEqual(
  new TemplateEmptyError().message,
  WORKOUT_TEMPLATE_EMPTY,
  "an empty template says why",
);

const blank = createSessionSchema.safeParse({
  session_date: "2026-09-19",
  template_id: templateId,
  note: "   ",
});
assertEqual(blank.success, true, "a real date is accepted");
assertEqual(
  blank.success ? blank.data.note : "fail",
  null,
  "a blank note becomes null",
);

const kept = createSessionSchema.safeParse({
  session_date: "2026-09-19",
  template_id: templateId,
  note: "  зал  ",
});
assertEqual(kept.success ? kept.data.note : null, "зал", "a note is trimmed");
assertEqual(
  createSessionSchema.safeParse({
    session_date: "2026-02-31",
    template_id: templateId,
  }).success,
  false,
  "31 February is not a date",
);

console.log("session errors ok");
