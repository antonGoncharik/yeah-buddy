import assert from "node:assert/strict";
import { toFormState } from "@/entities/food";
import { applyFoodLabel } from "./apply-food-label";

const scanned = {
  name: "Творог 5%",
  protein_per_100: 16,
  fat_per_100: 5,
  carbs_per_100: 3.24,
  kcal_per_100: 121,
  state: "as_is" as const,
  portion_g: 180,
  remaining: 4,
};

const filled = applyFoodLabel(toFormState(), scanned);
assert.equal(filled.name, "Творог 5%", "name from the label");
assert.equal(filled.protein_per_100, "16", "protein");
assert.equal(filled.fat_per_100, "5", "fat");
assert.equal(filled.carbs_per_100, "3.2", "carbs rounded like the card");
assert.equal(filled.state, "as_is", "state");
assert.equal(filled.default_portion_g, "180", "portion grams");
assert.equal(filled.default_portion_label, "", "portion label cleared");
assert.equal(filled.brand, "", "brand stays empty");
assert.equal(filled.is_favorite, false, "favorite stays");

const kept = applyFoodLabel(
  {
    ...toFormState(),
    name: "Своё имя",
    default_portion_g: "50",
    default_portion_label: "пачка",
    state: "raw",
  },
  { ...scanned, name: "Другое", portion_g: null, state: null },
);
assert.equal(kept.name, "Своё имя", "typed name stays");
assert.equal(
  kept.default_portion_g,
  "50",
  "portion stays without a scan portion",
);
assert.equal(kept.default_portion_label, "пачка", "portion label stays");
assert.equal(kept.state, "raw", "state stays when the scan has none");
assert.equal(kept.protein_per_100, "16", "macros still apply");
