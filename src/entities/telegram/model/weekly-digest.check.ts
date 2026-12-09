import { weeklyDigestText } from "./weekly-digest";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(
  weeklyDigestText({
    proteinHit: 5,
    proteinDays: 7,
    gymSessions: 3,
    gymPrevious: null,
    weightDelta: null,
    records: 0,
  }),
  "📅 Неделя: белок 5/7, зал 3 тренировки",
  "protein and three sessions",
);

assertEqual(
  weeklyDigestText({
    proteinHit: 0,
    proteinDays: 0,
    gymSessions: 1,
    gymPrevious: 1,
    weightDelta: -0.6,
    records: 2,
  }),
  "📅 Неделя: белок —, зал 1 тренировка, вес −0.6 кг к прошлой неделе, 2 рекорда",
  "weight and two records, same gym count is omitted",
);

assertEqual(
  weeklyDigestText({
    proteinHit: 1,
    proteinDays: 1,
    fatHit: 1,
    fatDays: 2,
    gymSessions: 0,
    gymPrevious: 2,
    weightDelta: 0.04,
    records: 1,
  }),
  "📅 Неделя: белок 1/1, жир 1/2, зал 0 тренировок (на прошлой неделе 2), 1 рекорд",
  "fat, a quieter gym week, and one record",
);

console.log("weekly digest ok");
