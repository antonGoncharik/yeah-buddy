import {
  eveningReminderDateForCandidate,
  middayReminderDateIfDue,
  normalizeReminderHour,
} from "./reminder-clock";
import {
  eveningDueTimezoneKeys,
  middayDueTimezoneKeys,
} from "./reminder-timezones";

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  if (actual !== expected) {
    throw new Error(
      `${label}: got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`,
    );
  }
}

const moscowEvening = new Date("2026-03-15T18:30:00.000Z");
assertEqual(
  eveningDueTimezoneKeys(["Europe/Moscow"], moscowEvening).join(),
  "Europe/Moscow",
  "moscow 21:30 local is evening due",
);
assertEqual(
  eveningDueTimezoneKeys(
    ["Europe/Moscow"],
    new Date("2026-03-15T10:00:00.000Z"),
  ).length,
  0,
  "moscow noon is not evening due",
);

const moscowMidday = new Date("2026-03-15T10:00:00.000Z");
assertEqual(
  middayDueTimezoneKeys(["Europe/Moscow"], moscowMidday).join(),
  "Europe/Moscow",
  "moscow 13:00 local is midday due",
);
assertEqual(
  middayDueTimezoneKeys(["Europe/Moscow"], moscowEvening).join(),
  "Europe/Moscow",
  "moscow 21:30 stays in midday timezone prefilter until 23:00",
);

const moscowReminder17 = new Date("2026-03-15T15:00:00.000Z");
assertEqual(
  eveningDueTimezoneKeys(["Europe/Moscow"], moscowReminder17).join(),
  "Europe/Moscow",
  "moscow 18:00 enters evening prefilter for hour-17 users",
);
assertEqual(
  eveningDueTimezoneKeys(
    ["Europe/Moscow"],
    new Date("2026-03-15T13:59:00.000Z"),
  ).length,
  0,
  "moscow 16:59 skips evening prefilter",
);

assertEqual(
  eveningReminderDateForCandidate({ date: "2026-03-15", hour: 17 }, null, 17),
  "2026-03-15",
  "reminder hour 17 due at 17:00",
);

assertEqual(
  eveningReminderDateForCandidate(
    { date: "2026-03-16", hour: 2 },
    "2026-03-14",
    21,
  ),
  "2026-03-15",
  "catch-up sends yesterday before 03:00",
);
assertEqual(
  eveningReminderDateForCandidate(
    { date: "2026-03-16", hour: 2 },
    "2026-03-15",
    21,
  ),
  null,
  "catch-up skips a day already reminded",
);
assertEqual(
  eveningReminderDateForCandidate({ date: "2026-03-16", hour: 4 }, null, 21),
  null,
  "morning after 03:00 waits for evening",
);
assertEqual(normalizeReminderHour(16), 21, "hour before 17 falls back");
assertEqual(normalizeReminderHour(17), 17, "hour 17 stays");
assertEqual(normalizeReminderHour(23), 23, "hour 23 stays");
assertEqual(normalizeReminderHour(24), 21, "hour 24 falls back");
assertEqual(
  middayReminderDateIfDue({ date: "2026-03-15", hour: 13 }, 17),
  "2026-03-15",
  "midday still opens when evening is 17:00",
);
assertEqual(
  middayReminderDateIfDue({ date: "2026-03-15", hour: 17 }, 17),
  null,
  "midday closes when the evening hour starts",
);

console.log("reminder timezones ok");
