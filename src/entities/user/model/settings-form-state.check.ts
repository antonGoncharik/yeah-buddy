import { kcalFromFields, parseMacro } from "./settings-form-state";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(parseMacro(""), null, "a blank macro drops");
assertEqual(parseMacro("-1"), null, "a negative macro drops");
assertEqual(parseMacro("12,5"), 12.5, "a comma macro stays");
assertEqual(
  kcalFromFields(undefined, "1", "1"),
  null,
  "a missing field has no kcal",
);
assertEqual(
  kcalFromFields("10", "0", "0"),
  40,
  "protein-only kcal is 4 per gram",
);
assertEqual(kcalFromFields("10", "nope", "0"), null, "a bad field has no kcal");

console.log("settings form ok");
