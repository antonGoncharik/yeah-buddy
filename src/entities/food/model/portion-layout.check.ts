import { layoutPortionGramSlots } from "./portion-layout";

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(
      `${label}: got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`,
    );
  }
}

const options = [
  { grams: 130, frequent: true },
  { grams: 80, frequent: true },
  { grams: 60, frequent: true },
  { grams: 100, frequent: true },
  { grams: 10, frequent: false },
  { grams: 50, frequent: false },
  { grams: 150, frequent: false },
  { grams: 200, frequent: false },
];

const history = [
  { grams: 80, label: "Как обычно · 80 г" },
  { grams: 100, label: "Вчера · 100 г" },
  { grams: 60, label: "1 шт · 60 г" },
];

const laid = layoutPortionGramSlots({
  options,
  history,
  defaultPortionG: 150,
});

assertEqual(
  laid.slots.map((slot) => slot.grams),
  [130, 80, 60, 100, 10, 50, 150, 200],
  "frequent order stays",
);
assertEqual(
  laid.history.map((chip) => chip.label),
  ["Вчера · 100 г", "1 шт · 60 г"],
  "usual leaves the top row",
);
assertEqual(laid.usual?.label, "Как обычно · 80 г", "usual is reserved");

const sameAsStandard = layoutPortionGramSlots({
  options,
  history,
  defaultPortionG: 80,
});
assertEqual(
  sameAsStandard.usual,
  null,
  "usual matching the standard is hidden",
);
assertEqual(
  sameAsStandard.history.map((chip) => chip.label),
  ["Вчера · 100 г", "1 шт · 60 г"],
  "other history stays when usual is hidden",
);

console.log("portion layout ok");
