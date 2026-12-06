import assert from "node:assert/strict";
import {
  formatLabelMacro,
  parseFoodLabelPayload,
  parseFoodLabelResult,
} from "./label-parse";

const valid = parseFoodLabelPayload({
  found: true,
  name: "  Творог\n 5%  ",
  protein_per_100: 16.04,
  fat_per_100: 5,
  carbs_per_100: 3.16,
  kcal_per_100: 121.4,
  state: "as_is",
  portion_g: 180,
});
assert.deepEqual(valid, {
  name: "Творог 5%",
  protein_per_100: 16,
  fat_per_100: 5,
  carbs_per_100: 3.2,
  kcal_per_100: 121,
  state: "as_is",
  portion_g: 180,
});

// found: false returns null
assert.equal(
  parseFoodLabelPayload({
    found: false,
    name: "",
    protein_per_100: 10,
    fat_per_100: 5,
    carbs_per_100: 20,
  }),
  null,
);

// Sum of macros > 105g per 100g is rejected (e.g. per-pack misread)
assert.equal(
  parseFoodLabelPayload({
    found: true,
    protein_per_100: 50,
    fat_per_100: 40,
    carbs_per_100: 30,
  }),
  null,
);

// Minor rounding up to 105g total is allowed (e.g. oil/nut labels)
assert.notEqual(
  parseFoodLabelPayload({
    found: true,
    protein_per_100: 0,
    fat_per_100: 99.9,
    carbs_per_100: 0,
    kcal_per_100: 899,
  }),
  null,
);

// Invalid optional fields become null without dropping macros
const partial = parseFoodLabelPayload({
  found: true,
  name: "   ",
  protein_per_100: "20,5",
  fat_per_100: 1.2,
  carbs_per_100: 0,
  kcal_per_100: 2500,
  state: "unknown_state",
  portion_g: 0,
});
assert.deepEqual(partial, {
  name: null,
  protein_per_100: 20.5,
  fat_per_100: 1.2,
  carbs_per_100: 0,
  kcal_per_100: null,
  state: null,
  portion_g: null,
});

// Client result parses remaining quota
const clientResult = parseFoodLabelResult({
  name: "Батончик Bombbar",
  protein_per_100: 33,
  fat_per_100: 9.5,
  carbs_per_100: 7.2,
  kcal_per_100: 285,
  state: "as_is",
  portion_g: 60,
  remaining: 3,
});
assert.equal(clientResult?.remaining, 3);
assert.equal(clientResult?.portion_g, 60);

// Formatting helper
assert.equal(formatLabelMacro(16), "16");
assert.equal(formatLabelMacro(3.24), "3.2");
