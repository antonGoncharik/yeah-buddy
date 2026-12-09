import assert from "node:assert/strict";

import { isReminderExtraKind } from "@/shared/lib/telegram/index.server";

import {
  GYM_NUDGE_AFTER_DAYS,
  MORNING_SESSION_HOUR,
  morningPlanSessionName,
  morningSessionText,
  noticeHourDue,
  noticeToggleOn,
  WEIGH_IN_AFTER_DAYS,
} from "./reminder-schedule";

assert.equal(noticeToggleOn(false), false, "a saved off notice stays off");
assert.equal(noticeToggleOn(true), true, "a saved on notice stays on");
assert.equal(
  noticeToggleOn(undefined),
  true,
  "a row saved before the column still sends",
);

assert.equal(WEIGH_IN_AFTER_DAYS, 7, "weigh-in waits seven full days");
assert.equal(GYM_NUDGE_AFTER_DAYS, 6, "gym nudge waits six days");

assert.equal(noticeHourDue(9, 9), true, "fires on the due hour");
assert.equal(noticeHourDue(11, 9), true, "catches up two hours late");
assert.equal(noticeHourDue(12, 9), false, "gives up after the catch-up window");
assert.equal(noticeHourDue(8, 9), false, "never fires early");
assert.equal(noticeHourDue(22, 20), true, "streak still goes out at 22:00");
assert.equal(noticeHourDue(23, 20), false, "streak stops before midnight");

assert.equal(MORNING_SESSION_HOUR, 8, "morning session is 08:00");
assert.equal(noticeHourDue(8, MORNING_SESSION_HOUR), true, "fires at 08:00");
assert.equal(
  noticeHourDue(10, MORNING_SESSION_HOUR),
  true,
  "catches up until 10",
);
assert.equal(noticeHourDue(11, MORNING_SESSION_HOUR), false, "stops at 11:00");
assert.equal(
  noticeHourDue(7, MORNING_SESSION_HOUR),
  false,
  "never fires at 07:00",
);
assert.equal(
  isReminderExtraKind("session"),
  true,
  "session counts toward the cap",
);
assert.equal(isReminderExtraKind("gym"), true, "gap nudge stays its own kind");
assert.equal(
  morningSessionText("Верх А"),
  "☀️ Сегодня «Верх А».",
  "morning copy names the session",
);
assert.equal(
  morningPlanSessionName({
    isTraining: true,
    templateName: "Верх А",
    sessionStatus: null,
  }),
  "Верх А",
  "weekday plan has a session",
);
assert.equal(
  morningPlanSessionName({
    isTraining: true,
    templateName: "Жим",
    sessionStatus: "planned",
  }),
  "Жим",
  "planned row has a session",
);
assert.equal(
  morningPlanSessionName({
    isTraining: true,
    templateName: "Жим",
    sessionStatus: "completed",
  }),
  null,
  "finished session is not an open plan",
);
assert.equal(
  morningPlanSessionName({
    isTraining: false,
    templateName: "Жим",
    sessionStatus: "skipped",
  }),
  null,
  "skipped day sends nothing",
);
assert.equal(
  morningPlanSessionName({
    isTraining: false,
    templateName: null,
    sessionStatus: null,
  }),
  null,
  "rest day sends nothing",
);
assert.equal(
  morningPlanSessionName({
    isTraining: true,
    templateName: "  ",
    sessionStatus: null,
  }),
  null,
  "a nameless plan sends nothing",
);
assert.equal(morningPlanSessionName(null), null, "missing plan sends nothing");

export default Promise.resolve();
