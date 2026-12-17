import { reviewRecentWeekLine } from "./review-week-line";

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  if (actual !== expected) {
    throw new Error(
      `${label}: got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`,
    );
  }
}

const line = reviewRecentWeekLine({
  to: "2026-12-17",
  days: [
    { date: "2026-12-11", protein: 100, weight: 80 },
    { date: "2026-12-12", protein: 40, weight: null },
    { date: "2026-12-17", protein: 160, weight: 79.4 },
    { date: "2026-12-10", protein: 200, weight: 90 },
  ],
  sessions: [
    { date: "2026-12-12", status: "completed" },
    { date: "2026-12-13", status: "skipped" },
    { date: "2026-12-16", status: "completed" },
    { date: "2026-12-01", status: "completed" },
  ],
});

assertEqual(
  line,
  "7 дней: белок 100 г, вес −0.6 кг, зал 2",
  "week keeps a low day in the average",
);
assertEqual(
  reviewRecentWeekLine({
    to: "2026-12-17",
    days: [{ date: "2026-12-17", protein: 0, weight: null }],
    sessions: [],
  }),
  null,
  "empty week stays quiet",
);
assertEqual(
  reviewRecentWeekLine({
    to: "2026-12-17",
    days: [{ date: "2026-12-17", protein: 150, weight: 81 }],
    sessions: [{ date: "2026-12-17", status: "completed" }],
    gym: false,
  }),
  "7 дней: белок 150 г, вес 81 кг",
  "gym off leaves the hall out",
);

console.log("review week line ok");
