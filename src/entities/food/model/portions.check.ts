import { gramsAfterPieceStep, namedPieceCount, portionChips } from "./portions";

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(
      `${label}: got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`,
    );
  }
}

const chips = portionChips({
  today: "2026-10-15",
  pieceGrams: 60,
  pieceLabel: "1 шт",
  logs: [
    { date: "2026-10-10", grams: 80 },
    { date: "2026-10-12", grams: 80 },
    { date: "2026-10-14", grams: 100 },
  ],
});

assertEqual(
  chips.map((chip) => chip.label),
  ["Как обычно · 80 г", "Вчера · 100 г", "1 шт · 60 г"],
  "usual, yesterday, and a named piece",
);

assertEqual(
  portionChips({
    today: "2026-10-15",
    logs: [{ date: "2026-10-15", grams: 150 }],
  }).map((chip) => chip.label),
  ["Сегодня · 150 г"],
  "one log is not yet a habit",
);

assertEqual(
  portionChips({
    today: "2026-10-15",
    pieceGrams: 50,
    pieceLabel: "50 г",
    logs: [
      { date: "2026-10-14", grams: 155 },
      { date: "2026-10-13", grams: 155 },
    ],
  }).map((chip) => chip.label),
  ["Как обычно · 155 г"],
  "a gram-only portion name is not a second chip",
);

assertEqual(namedPieceCount(90, 30, "1 шт"), 3, "90 g is three 30 g pieces");
assertEqual(
  namedPieceCount(60, 30, "  ломтик  "),
  2,
  "a named slice still counts",
);
assertEqual(
  namedPieceCount(150, 50, "50 г = 1 шт"),
  3,
  "starter piece label still counts",
);
assertEqual(namedPieceCount(30, 30, "1 шт"), 1, "one piece");
assertEqual(namedPieceCount(100, 30, "1 шт"), null, "not an exact multiple");
assertEqual(
  namedPieceCount(90, 30, "30 г"),
  null,
  "a grams label is not a piece",
);
assertEqual(
  namedPieceCount(90, 30, "30 мл"),
  null,
  "a millilitre label is not a piece",
);
assertEqual(namedPieceCount(90, 30, null), null, "no piece label");
assertEqual(namedPieceCount(90, 30, "   "), null, "blank piece label");
assertEqual(namedPieceCount(90, 0, "1 шт"), null, "zero piece grams");
assertEqual(namedPieceCount(90, null, "1 шт"), null, "missing piece grams");
assertEqual(namedPieceCount(0, 30, "1 шт"), null, "zero logged grams");
assertEqual(gramsAfterPieceStep(90, 30, "1 шт", 1), 120, "plus adds one piece");
assertEqual(
  gramsAfterPieceStep(90, 30, "1 шт", -1),
  60,
  "minus removes one piece",
);
assertEqual(gramsAfterPieceStep(30, 30, "1 шт", -1), 0, "zero clears the line");
assertEqual(
  gramsAfterPieceStep(100, 30, "1 шт", 1),
  null,
  "a partial portion does not step",
);
assertEqual(
  gramsAfterPieceStep(800_000, 400_000, "1 шт", 1),
  null,
  "plus stops at the gram ceiling",
);
