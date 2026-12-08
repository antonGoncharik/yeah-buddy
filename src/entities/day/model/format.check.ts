import { formatIsoDate, formatYearMonth, groupByMonth } from "./format";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(
  formatIsoDate("2026-09-11", "d MMMM"),
  "11 сентября",
  "11 сентября",
);
assertEqual(
  formatIsoDate("nope", "d MMMM"),
  "nope",
  "a bad date stays as written",
);

const month = formatYearMonth("2026-09").toLocaleLowerCase("ru");
assertEqual(
  month.includes("сентябр") && month.includes("2026"),
  true,
  "сентябрь 2026",
);
assertEqual(formatYearMonth("nope"), "nope", "a bad month stays as written");

const groups = groupByMonth(
  ["2026-09-11", "2026-09-19", "2026-10-01", "2026-09-02"],
  (date) => date,
);
assertEqual(
  groups.map((group) => group.key),
  ["2026-09", "2026-10", "2026-09"],
  "a month groups only with the row before it",
);
assertEqual(groups[0]?.items.length, 2, "two September days stay together");
assertEqual(
  groups[0]?.label.toLocaleLowerCase("ru").includes("сентябр"),
  true,
  "the group label names September",
);

console.log("day format ok");
