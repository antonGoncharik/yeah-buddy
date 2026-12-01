import assert from "node:assert/strict";
import {
  buildDateRange,
  formatWeekdaysSummary,
  isoWeekdayFromDate,
  projectWorkoutSchedule,
} from "./schedule";

const templates = [
  { id: "upper-a", name: "Верх А" },
  { id: "lower-a", name: "Низ А" },
  { id: "upper-b", name: "Верх Б" },
];

// 2026-11-30 is Monday (1), 2026-12-06 is Sunday (7)
assert.equal(isoWeekdayFromDate("2026-11-30"), 1);
assert.equal(isoWeekdayFromDate("2026-12-02"), 3);
assert.equal(isoWeekdayFromDate("2026-12-06"), 7);
assert.equal(formatWeekdaysSummary([5, 1, 3, 1]), "Пн · Ср · Пт");
assert.equal(formatWeekdaysSummary([]), "Свободная очередь");

const weekDates = buildDateRange("2026-11-30", "2026-12-06");
assert.equal(weekDates.length, 7);

// 1. Monday morning: Mon/Wed/Fri projects full queue forward
const mondayProjection = projectWorkoutSchedule({
  dates: weekDates,
  today: "2026-11-30",
  trainingWeekdays: [1, 3, 5],
  overrides: [],
  sessions: [],
  activeTemplates: templates,
  skipTemplateIds: [],
  lastCompletedTemplateId: "upper-b",
});

assert.deepEqual(
  mondayProjection
    .filter((d) => d.isTraining)
    .map((d) => `${d.date}:${d.templateId}`),
  ["2026-11-30:upper-a", "2026-12-02:lower-a", "2026-12-04:upper-b"],
  "Mon/Wed/Fri rotates cleanly through active queue",
);

// 2. Missed Monday ("no rotten Monday"): on Tuesday, Wed automatically gets upper-a!
const tuesdayAfterMissedMon = projectWorkoutSchedule({
  dates: weekDates,
  today: "2026-12-01",
  trainingWeekdays: [1, 3, 5],
  overrides: [],
  sessions: [],
  activeTemplates: templates,
  skipTemplateIds: [],
  lastCompletedTemplateId: "upper-b",
});

assert.equal(tuesdayAfterMissedMon[0]?.isTraining, false);
assert.deepEqual(
  tuesdayAfterMissedMon
    .filter((d) => d.isTraining)
    .map((d) => `${d.date}:${d.templateId}`),
  ["2026-12-02:upper-a", "2026-12-04:lower-a"],
  "Missed Monday shifts queue smoothly to Wednesday without losing Upper A",
);

// 3. Postpone Wednesday to Thursday + pin specific template on Saturday
const withOverrides = projectWorkoutSchedule({
  dates: weekDates,
  today: "2026-12-02",
  trainingWeekdays: [1, 3, 5],
  overrides: [
    { scheduled_date: "2026-12-02", state: "rest", template_id: null },
    { scheduled_date: "2026-12-03", state: "training", template_id: null },
    { scheduled_date: "2026-12-05", state: "training", template_id: "upper-a" },
  ],
  sessions: [
    { session_date: "2026-11-30", status: "completed", template_id: "upper-a" },
  ],
  activeTemplates: templates,
  skipTemplateIds: [],
  lastCompletedTemplateId: "upper-a",
});

assert.equal(withOverrides[0]?.source, "session_completed");
assert.equal(
  withOverrides[2]?.isTraining,
  false,
  "Wednesday overridden to rest",
);
assert.equal(
  withOverrides[3]?.templateId,
  "lower-a",
  "Thursday gets next queued Lower A",
);
assert.equal(
  withOverrides[4]?.templateId,
  "upper-b",
  "Friday continues with Upper B",
);
assert.equal(
  withOverrides[5]?.templateId,
  "upper-a",
  "Saturday honours pinned Upper A",
);

console.log("workout schedule ok");
