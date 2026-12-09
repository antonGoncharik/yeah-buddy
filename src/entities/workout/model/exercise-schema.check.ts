import {
  exerciseCatalogLinkSchema,
  exerciseCreateSchema,
  exerciseUpdateSchema,
  StartingMaxLockedError,
} from "./exercise-schema";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(
  exerciseCreateSchema.safeParse({
    name: "  ",
    category: "base",
    workout_type: "dynamic",
  }).success,
  false,
  "a blank name fails",
);

const created = exerciseCreateSchema.safeParse({
  name: "  Жим  ",
  short_name: "   ",
  category: "base",
  workout_type: "static",
});
assertEqual(created.success, true, "a static exercise is accepted");
if (created.success) {
  assertEqual(created.data.name, "Жим", "the name is trimmed");
  assertEqual(created.data.short_name, null, "a blank short name is null");
  assertEqual(created.data.unit, "seconds", "static defaults to seconds");
  assertEqual(created.data.weight_step, 2.5, "the step defaults to 2.5");
  assertEqual(
    created.data.formula_preset,
    "barbell",
    "the preset defaults to a barbell",
  );
}

assertEqual(
  exerciseUpdateSchema.safeParse({
    name: "Жим",
    category: "base",
    workout_type: "dynamic",
    weight_step: 0,
  }).success,
  false,
  "a zero step fails",
);

const catalog = "11111111-1111-4111-8111-111111111111";
assertEqual(
  exerciseCatalogLinkSchema.safeParse({ catalog_exercise_id: null }).success,
  true,
  "a catalog link can be cleared",
);
assertEqual(
  exerciseCatalogLinkSchema.safeParse({ catalog_exercise_id: catalog }).success,
  true,
  "a catalog uuid is accepted",
);
assertEqual(
  exerciseCatalogLinkSchema.safeParse({ catalog_exercise_id: "bench" }).success,
  false,
  "a catalog link wants a uuid",
);
assertEqual(
  new StartingMaxLockedError().message,
  "Пока идёт цикл, максимум поднимается на смене этапа.",
  "a running cycle locks the starting max",
);

console.log("exercise schema ok");
