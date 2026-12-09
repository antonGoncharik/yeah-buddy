import { parseNonneg, toFormState, toPayload } from "./food-form-state";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(parseNonneg(" -1 "), null, "a negative number drops");
assertEqual(parseNonneg("1,5"), 1.5, "a comma is a decimal");
assertEqual(parseNonneg(""), 0, "a blank field is zero");
assertEqual(parseNonneg("нет"), null, "a word drops");

const form = {
  ...toFormState(),
  name: " Творог ",
  protein_per_100: "18",
  fat_per_100: "5",
  carbs_per_100: "3",
};
assertEqual(toPayload(form, null), null, "kcal has to be known");
assertEqual(
  toPayload({ ...form, name: "  " }, 127),
  null,
  "a blank name drops",
);
const saved = toPayload(form, 127);
assertEqual(saved?.name, "Творог", "the name is trimmed");
assertEqual(saved?.kcal_per_100, 127, "the counted kcal is kept");
assertEqual(saved?.brand, null, "an empty brand is null");
assertEqual(
  toPayload({ ...form, default_portion_g: "0" }, 127),
  null,
  "a zero portion drops",
);

console.log("food form ok");
