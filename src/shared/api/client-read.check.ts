import {
  firstRecord,
  isRecord,
  mapRecordList,
  readKeyedRecord,
  toNullableNumber,
  toNullableString,
  toNumber,
} from "./client-read";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(toNumber("12"), 12, "numeric string");
assertEqual(toNumber("nope"), 0, "bad number is zero");
assertEqual(toNumber(Number.NaN), 0, "nan is zero");
assertEqual(toNullableNumber(""), null, "blank number");
assertEqual(toNullableNumber(null), null, "null number");
assertEqual(toNullableNumber("1.5"), 1.5, "decimal string");
assertEqual(toNullableNumber("nope"), null, "bad nullable");
assertEqual(toNullableString("  овсянка  "), "овсянка", "trimmed string");
assertEqual(toNullableString("   "), null, "blank string");
assertEqual(toNullableString(1), null, "non-string");
assertEqual(isRecord({ a: 1 }), true, "object");
assertEqual(isRecord([1]), false, "array is not a record");
assertEqual(isRecord(null), false, "null is not a record");
assertEqual(firstRecord([{ id: "a" }, { id: "b" }]), { id: "a" }, "first row");
assertEqual(firstRecord([]), null, "empty list");
assertEqual(firstRecord({ id: "a" }), { id: "a" }, "object itself");
assertEqual(
  readKeyedRecord({ food: { id: "f" } }, "food"),
  { id: "f" },
  "keyed",
);
assertEqual(readKeyedRecord({ food: [] }, "food"), null, "keyed list");
assertEqual(
  mapRecordList([{ id: "a" }, "skip", { id: "" }, null], (row) =>
    row.id ? String(row.id) : null,
  ),
  ["a"],
  "maps only records",
);
assertEqual(
  mapRecordList({ id: "a" }, (row) => row),
  [],
  "non-list",
);
