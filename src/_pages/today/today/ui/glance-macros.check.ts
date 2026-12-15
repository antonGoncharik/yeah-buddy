import { glanceMacroMarks } from "./glance-macros";

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(
      `${label}: got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`,
    );
  }
}

const closed = glanceMacroMarks({
  protein: 193.4,
  fat: 66.1,
  carbs: 62.5,
  targetProtein: 200,
  targetFat: 60,
  targetCarbs: 70,
});

assertEqual(
  closed.map((mark) => [mark.letter, mark.closed, mark.ratio]),
  [
    ["Б", true, 193.4 / 200],
    ["Ж", true, 1],
    ["У", true, 62.5 / 70],
  ],
  "screenshot day is inside every band",
);

const mixed = glanceMacroMarks({
  protein: 250,
  fat: 80,
  carbs: 40,
  targetProtein: 200,
  targetFat: 60,
  targetCarbs: 70,
});

assertEqual(
  mixed.map((mark) => [mark.closed, mark.ratio]),
  [
    [true, 1],
    [false, 1],
    [false, 40 / 70],
  ],
  "protein surplus stays closed, fat over and carbs under do not",
);

assertEqual(
  glanceMacroMarks({
    protein: 10,
    fat: 10,
    carbs: 10,
    targetProtein: 0,
    targetFat: 0,
    targetCarbs: 0,
  }).every((mark) => !mark.active && !mark.closed),
  true,
  "no target, no arc",
);

console.log("glance macros ok");
