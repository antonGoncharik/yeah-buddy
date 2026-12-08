import {
  parseAverages,
  parseDayRow,
  parseEnergy,
  parseFeels,
  parseFoodShare,
  parseGymNote,
  parseHalves,
  parseLastRecap,
  parseMaxRow,
  parseMealPlate,
  parseMeasure,
  parseNamedCount,
  parseNamedPercent,
  parseRateHalves,
  parseRecord,
  parseSessionRow,
  parseWeekTonnage,
  parseWeight,
  stringList,
  toCoverage,
} from "./parse-review-fields";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(stringList(["a", 1, "b"]), ["a", "b"], "strings only");
assertEqual(stringList("a"), [], "non-list");
assertEqual(toCoverage("thin"), "thin", "known coverage");
assertEqual(toCoverage("nope"), "ok", "unknown coverage");

assertEqual(
  parseNamedCount({ name: "Жим", count: "3" }),
  {
    name: "Жим",
    count: 3,
  },
  "named count",
);
assertEqual(parseNamedCount({ count: 1 }), null, "count without a name");
assertEqual(
  parseGymNote({ date: "2026-09-01", note: "тяжело", name: 1 }),
  { date: "2026-09-01", name: "1", note: "тяжело" },
  "note name is coerced",
);
assertEqual(parseGymNote({ note: "x" }), null, "note needs a date");

assertEqual(
  parseSessionRow({
    date: "2026-09-01",
    status: "skipped",
    kind: "static",
    feel: "nope",
    work: "  ",
    as_planned: true,
    plan_hit: "2",
  }),
  {
    date: "2026-09-01",
    name: "",
    kind: "static",
    status: "skipped",
    plan_hit: 2,
    plan_total: 0,
    as_planned: true,
    note: null,
    feel: null,
    work: null,
  },
  "session defaults",
);
assertEqual(parseSessionRow({ name: "Жим" }), null, "session needs a date");

assertEqual(parseMaxRow({ percent: 1 }), null, "max needs a name");
assertEqual(
  parseMaxRow({ name: "Жим", percent: "4.5", delta: "" })?.percent,
  4.5,
  "max percent",
);
assertEqual(
  parseNamedPercent({ name: "База" }),
  { name: "База", percent: 0 },
  "percent default",
);
assertEqual(parseLastRecap("nope"), null, "recap object");
assertEqual(
  parseLastRecap({ from: "Разгон", grown: "2" }),
  {
    from: "Разгон",
    to: "",
    avg_percent: null,
    grown: 2,
  },
  "recap fields",
);

assertEqual(
  parseRecord({ name: "Жим", date: "2026-09-01", weight: 100 }),
  null,
  "record needs previous",
);
assertEqual(
  parseRecord({ name: "Жим", date: "2026-09-01", weight: 100, previous: 90 }),
  { name: "Жим", date: "2026-09-01", weight: 100, previous: 90 },
  "record",
);
assertEqual(
  parseWeekTonnage({ start: "2026-09-01", tonnage: 0 }),
  null,
  "zero tonnage",
);
assertEqual(
  parseWeekTonnage({ start: "2026-09-01", tonnage: 1200 }),
  {
    start: "2026-09-01",
    tonnage: 1200,
  },
  "week tonnage",
);
assertEqual(parseRateHalves({ first: 1 }), null, "halves need both");
assertEqual(
  parseRateHalves({ first: 1, second: "2" }),
  { first: 1, second: 2 },
  "rate halves",
);
assertEqual(parseFeels(null), { easy: 0, close: 0, miss: 0 }, "empty feels");
assertEqual(
  parseFeels({ easy: "2", miss: 1 }),
  { easy: 2, close: 0, miss: 1 },
  "feels",
);

assertEqual(parseAverages(null), null, "averages object");
assertEqual(
  parseAverages({ count: "2", fact: { protein: "10" } })?.fact.protein,
  10,
  "average macros",
);
assertEqual(
  parseHalves({ first: { count: 1 }, second: null }),
  null,
  "both halves",
);
assertEqual(
  parseDayRow({
    date: "2026-09-01",
    training: true,
    protein: "140",
    weight: "",
  }),
  {
    date: "2026-09-01",
    training: true,
    protein: 140,
    protein_target: 0,
    fat: 0,
    fat_target: 0,
    carbs: 0,
    carbs_target: 0,
    kcal: 0,
    kcal_target: 0,
    weight: null,
    waist: null,
  },
  "day row",
);
assertEqual(parseDayRow({ protein: 1 }), null, "day needs a date");
assertEqual(parseMeasure({ logged: 0 }), null, "no waist logs");
assertEqual(
  parseMeasure({ logged: 2, start: 80, end: "81" }),
  {
    logged: 2,
    start: 80,
    end: 81,
    delta: null,
  },
  "waist",
);
assertEqual(
  parseEnergy({ kcal: 2000, intake: 1800, span: 6, logged: 1 }),
  null,
  "short energy window",
);
assertEqual(
  parseEnergy({
    kcal: 2000,
    intake: 1800,
    span: 7,
    logged: 1,
    target: 0,
    delta: -200,
  }),
  { kcal: 2000, intake: 1800, target: null, delta: -200, span: 7, logged: 1 },
  "energy drops a zero target",
);
assertEqual(parseWeight(null).logged, 0, "missing weight");
assertEqual(parseFoodShare({ protein: 10 }), null, "food needs a name");
assertEqual(
  parseFoodShare({ name: "Творог", protein: "30" })?.protein,
  30,
  "food share",
);
assertEqual(parseMealPlate({ meal: "brunch" }), null, "unknown meal");
assertEqual(
  parseMealPlate({ meal: "breakfast", kcal: "400" })?.meal,
  "breakfast",
  "meal plate",
);
