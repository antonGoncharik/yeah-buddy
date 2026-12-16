import assert from "node:assert/strict";
import type { FoodLabelResult } from "./label-types";
import {
  clearPendingFoodLabel,
  peekPendingFoodLabel,
  stashPendingFoodLabel,
} from "./pending-food-label";

const memory = new Map<string, string>();
Object.defineProperty(globalThis, "sessionStorage", {
  configurable: true,
  writable: true,
  value: {
    getItem(key: string) {
      return memory.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      memory.set(key, value);
    },
    removeItem(key: string) {
      memory.delete(key);
    },
    clear() {
      memory.clear();
    },
    key() {
      return null;
    },
    get length() {
      return memory.size;
    },
  },
});

const label: FoodLabelResult = {
  name: "Творог 5%",
  protein_per_100: 16,
  fat_per_100: 5,
  carbs_per_100: 3.2,
  kcal_per_100: 121,
  state: "as_is",
  portion_g: 180,
  remaining: 4,
};

memory.clear();
assert.equal(peekPendingFoodLabel(), null, "empty store");

stashPendingFoodLabel(label);
assert.deepEqual(peekPendingFoodLabel(), label, "peek keeps the scan");
assert.deepEqual(peekPendingFoodLabel(), label, "peek does not consume");

clearPendingFoodLabel();
assert.equal(peekPendingFoodLabel(), null, "clear drops the scan");

memory.set("yb.foodLabel", "not-json");
assert.equal(peekPendingFoodLabel(), null, "bad json is dropped");
assert.equal(memory.has("yb.foodLabel"), false, "bad json is removed");

memory.set(
  "yb.foodLabel",
  JSON.stringify({ name: "Пусто", protein_per_100: 10 }),
);
assert.equal(peekPendingFoodLabel(), null, "incomplete label is dropped");
assert.equal(memory.has("yb.foodLabel"), false, "incomplete label is removed");
