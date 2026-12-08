import { readSessionSwapOptions } from "./session-swap-options";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(
  readSessionSwapOptions(null),
  { muscle: null, muscleId: null, options: [] },
  "empty payload",
);

const read = readSessionSwapOptions({
  muscle: "Грудь",
  muscleId: "chest",
  options: [
    {
      exerciseId: "bench",
      name: "Жим",
      line: "штанга",
      equipment: "barbell",
      fromCatalog: true,
    },
    { exerciseId: "row", name: "Тяга", equipment: "cable" },
    { name: "без id" },
    null,
  ],
});

assertEqual(read.muscle, "Грудь", "muscle label");
assertEqual(read.muscleId, "chest", "muscle id");
assertEqual(read.options.length, 2, "rows without an id drop");
assertEqual(read.options[0]?.equipment, "barbell", "barbell stays");
assertEqual(read.options[0]?.fromCatalog, true, "catalog flag");
assertEqual(
  read.options[1]?.equipment,
  "dumbbell",
  "unknown equipment is a dumbbell",
);
assertEqual(read.options[1]?.line, null, "a missing line stays empty");
assertEqual(read.options[1]?.fromCatalog, false, "catalog flag is only true");

console.log("session swap options ok");
