import {
  cookedPortionGrams,
  gramsChipForMode,
  yieldEquivalentLabel,
} from "./yield-copy";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const pair = { from_g: 100, to_g: 250 };

assertEqual(
  yieldEquivalentLabel(100, "native", pair, "Сырое"),
  "250 г готового",
  "native grams show the cooked side",
);
assertEqual(
  yieldEquivalentLabel(200, "cooked", pair, "Сырое"),
  "200 г сырое",
  "cooked mode uses the lowercased native label",
);
assertEqual(
  yieldEquivalentLabel(0, "native", pair, "Сырое"),
  "100 → 250",
  "zero grams shows the pair",
);

assertEqual(cookedPortionGrams(null, pair), null, "no portion");
assertEqual(cookedPortionGrams(0, pair), null, "zero portion");
assertEqual(cookedPortionGrams(100, pair), 250, "100 raw cooks to 250");
assertEqual(cookedPortionGrams(100, null), null, "no pair");

assertEqual(
  gramsChipForMode("cooked", pair, 100, "пачка"),
  { grams: 250, label: "250 г готового" },
  "cooked chip shows cooked grams",
);
assertEqual(
  gramsChipForMode("native", pair, 100, "пачка"),
  { grams: 100, label: "пачка" },
  "native chip keeps the pack",
);

console.log("yield copy ok");
