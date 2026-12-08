import {
  convertYieldGrams,
  formatYieldGrams,
  isYieldSourceState,
  parseFoodYield,
  parseGramsInput,
  parseYieldPair,
  stepYieldGrams,
  switchGramsMode,
  toCookedGrams,
  toNativeGrams,
} from "./yield";

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  if (actual !== expected) {
    throw new Error(
      `${label}: got ${String(actual)}, expected ${String(expected)}`,
    );
  }
}

const chicken = parseFoodYield({
  state: "raw",
  yield_from_g: 150,
  yield_to_g: 110,
});
if (!chicken) {
  throw new Error("chicken yield missing");
}

assertEqual(toCookedGrams(150, chicken), 110, "150 raw -> 110 cooked");
assertEqual(
  toNativeGrams(110, "cooked", chicken),
  150,
  "110 cooked -> 150 raw",
);
assertEqual(toNativeGrams(150, "native", chicken), 150, "native stays native");
assertEqual(convertYieldGrams(70, 70, 210), 210, "70 dry -> 210 cooked");
assertEqual(formatYieldGrams(136.36), "136.4", "one decimal");
assertEqual(formatYieldGrams(150), "150", "integer grams");
assertEqual(stepYieldGrams("150", 1), "160", "grams step up by 10");
assertEqual(stepYieldGrams("8", -1), "0", "grams stop at zero");
assertEqual(stepYieldGrams("", 1), "10", "empty grams start at a step");
assertEqual(
  toNativeGrams(
    switchGramsMode(110, "cooked", "native", chicken),
    "native",
    chicken,
  ),
  150,
  "switch cooked to native",
);
assertEqual(
  parseFoodYield({ state: "cooked", yield_from_g: 150, yield_to_g: 110 }),
  null,
  "cooked has no pair",
);
assertEqual(
  parseFoodYield({ state: "raw", yield_from_g: 150, yield_to_g: null }),
  null,
  "incomplete pair",
);

assertEqual(isYieldSourceState("dry"), true, "dry is a yield source");
assertEqual(isYieldSourceState("cooked"), false, "cooked is not a source");
assertEqual(parseGramsInput("1,5"), 1.5, "a comma gram input");
assertEqual(parseGramsInput("0"), null, "zero grams are empty");
assertEqual(parseYieldPair(100, 0), null, "a zero cooked side drops");

console.log("food yield ok");
