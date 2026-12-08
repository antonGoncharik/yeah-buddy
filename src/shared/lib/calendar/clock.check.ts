import { localClock, resolveTimeZone } from "./clock";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(resolveTimeZone("  "), "Europe/Moscow", "blank zone");
assertEqual(resolveTimeZone("x".repeat(65)), "Europe/Moscow", "long zone");
assertEqual(resolveTimeZone(" Europe/Minsk "), "Europe/Minsk", "trimmed zone");
assertEqual(
  localClock(new Date("2026-09-11T21:30:00.000Z"), "Europe/Minsk"),
  { date: "2026-09-12", hour: 0 },
  "minsk is three hours ahead",
);
assertEqual(
  localClock(new Date("2026-09-11T18:00:00.000Z"), "not-a-zone"),
  localClock(new Date("2026-09-11T18:00:00.000Z"), "Europe/Moscow"),
  "invalid zone uses moscow",
);
