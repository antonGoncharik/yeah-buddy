import { WORKOUT_NOT_FOUND } from "@/shared/lib/core";
import {
  rotationPatchSchema,
  TemplateNotFoundError,
  templateWriteSchema,
} from "./template-schema";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const exerciseId = "11111111-1111-4111-8111-111111111111";

assertEqual(
  templateWriteSchema.safeParse({ name: "Жим", kind: "dynamic" }).success,
  false,
  "a template needs exercises",
);
const written = templateWriteSchema.safeParse({
  name: "  Жим  ",
  kind: "static",
  exercise_ids: [exerciseId],
});
assertEqual(written.success, true, "exercise ids are accepted");
assertEqual(
  written.success ? written.data.name : null,
  "Жим",
  "the name is trimmed",
);
assertEqual(
  written.success ? written.data.slots : null,
  [{ exercise_id: exerciseId, plan: null }],
  "plain ids become slots without a plan",
);

assertEqual(
  rotationPatchSchema.safeParse({
    rotation: [{ id: exerciseId, sort_order: 1, is_active: true }],
  }).success,
  true,
  "a rotation row is accepted",
);
assertEqual(
  rotationPatchSchema.safeParse({
    rotation: [{ id: "bench", sort_order: 1, is_active: true }],
  }).success,
  false,
  "a rotation id is a uuid",
);
assertEqual(
  new TemplateNotFoundError().message,
  WORKOUT_NOT_FOUND,
  "a missing template says so",
);

console.log("template schema ok");
