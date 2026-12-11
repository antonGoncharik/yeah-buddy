import { readFileSync } from "node:fs";
import { join } from "node:path";

import { formatKcal, formatMacro } from "@/entities/nutrition";
import {
  composeEveningMessage,
  composeReminderMessage,
  reminderDayCard,
  weekRecapText,
} from "@/entities/telegram";
import {
  TIMEZONE_CHOICES,
  timezoneCaption,
  timezoneChoiceLabel,
  timezoneChoicesFor,
  timezoneZoneName,
} from "@/shared/lib/telegram";
import {
  eveningNoticeSkipped,
  gymDoneForReminder,
  isCronAuthorized,
  isoWeekdaySun0,
  localClock,
  middayReminderDateIfDue,
  reminderDateIfDue,
  reminderText,
  resolveTimeZone,
} from "./reminders";

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(resolveTimeZone(null), "Europe/Moscow", "empty tz defaults");
assertEqual(resolveTimeZone("not-a-zone"), "Europe/Moscow", "invalid tz");
assertEqual(resolveTimeZone("UTC"), "UTC", "keeps valid tz");
for (const choice of TIMEZONE_CHOICES) {
  assertEqual(resolveTimeZone(choice.id), choice.id, `${choice.id} is valid`);
}
assertEqual(
  reminderDateIfDue({ date: "2026-09-11", hour: 21 }),
  "2026-09-11",
  "21:00 is tonight",
);
assertEqual(
  reminderDateIfDue({ date: "2026-09-11", hour: 22 }),
  "2026-09-11",
  "after 21:00 still tonight",
);
assertEqual(
  reminderDateIfDue({ date: "2026-09-11", hour: 20 }),
  null,
  "before 21:00 waits",
);
assertEqual(
  reminderDateIfDue({ date: "2026-09-01", hour: 3 }),
  null,
  "morning waits for evening",
);
assertEqual(
  middayReminderDateIfDue({ date: "2026-09-11", hour: 13 }),
  "2026-09-11",
  "midday window opens at 13",
);
assertEqual(
  middayReminderDateIfDue({ date: "2026-09-11", hour: 12 }),
  null,
  "before midday hour",
);
assertEqual(
  middayReminderDateIfDue({ date: "2026-09-11", hour: 21 }),
  null,
  "evening uses other job",
);
assertEqual(isoWeekdaySun0("2026-09-13"), 0, "sunday");
assertEqual(isoWeekdaySun0("2026-09-17"), 4, "thursday");
assertEqual(
  timezoneCaption("Europe/Moscow", new Date("2026-09-11T17:00:00.000Z")),
  "Москва · сейчас 20:00",
  "moscow caption",
);
assertEqual(
  timezoneZoneName("America/Los_Angeles"),
  "America/Los Angeles",
  "underscores become spaces",
);
assertEqual(timezoneChoiceLabel("Europe/Moscow"), "Москва", "moscow label");
assertEqual(
  timezoneChoicesFor("America/Los_Angeles")[0]?.id,
  "America/Los_Angeles",
  "unknown zone stays on the list",
);
assertEqual(
  timezoneChoicesFor("Europe/Moscow")[0]?.id,
  "Europe/Kaliningrad",
  "known zone is not duplicated",
);

const moscowEvening = localClock(
  new Date("2026-09-11T17:00:00.000Z"),
  "Europe/Moscow",
);
assertEqual(moscowEvening, { date: "2026-09-11", hour: 20 }, "Moscow 20:00");

const moscowNextDay = localClock(
  new Date("2026-09-11T21:30:00.000Z"),
  "Europe/Moscow",
);
assertEqual(moscowNextDay.date, "2026-09-12", "Moscow past midnight");
assertEqual(moscowNextDay.hour, 0, "Moscow 00:30");

const laYesterday = localClock(
  new Date("2026-09-11T04:00:00.000Z"),
  "America/Los_Angeles",
);
assertEqual(laYesterday.date, "2026-09-10", "LA still previous date");

assertEqual(
  gymDoneForReminder({ isTrainingDay: true, sessionStatus: "completed" }),
  true,
  "closed session is done",
);
assertEqual(
  gymDoneForReminder({ isTrainingDay: true, sessionStatus: "planned" }),
  false,
  "open session is not done",
);
assertEqual(
  gymDoneForReminder({ isTrainingDay: false, sessionStatus: null }),
  true,
  "rest day is done",
);
assertEqual(
  gymDoneForReminder({ isTrainingDay: true, sessionStatus: null }),
  false,
  "training day without session is due",
);
assertEqual(
  gymDoneForReminder({ isTrainingDay: null, sessionStatus: null }),
  false,
  "unopened day is due",
);
assertEqual(
  gymDoneForReminder({ isTrainingDay: false, sessionStatus: "skipped" }),
  true,
  "skipped session is done",
);

assertEqual(
  reminderText({
    foodLogged: true,
    gymDone: false,
    nextTemplateName: "День 1",
  }),
  "🏋️ Тренировка «День 1» ещё не закрыта. Допиши сейчас или оставь на завтра.",
  "food done gym still due",
);
assertEqual(
  reminderText({
    foodLogged: false,
    gymDone: true,
    nextTemplateName: "День 1",
  }),
  "🍽 Еда за сегодня пустая. Запиши, пока помнишь.",
  "gym done food still empty",
);
assertEqual(
  reminderText({
    foodLogged: true,
    gymDone: true,
    nextTemplateName: "День 1",
  }),
  "",
  "logged food and closed gym stay quiet",
);
assertEqual(
  reminderText({
    foodLogged: true,
    gymDone: false,
    nextTemplateName: null,
  }),
  "",
  "food done and no circle stays quiet",
);
assertEqual(
  reminderText({
    foodLogged: false,
    gymDone: false,
    nextTemplateName: null,
  }),
  "🍽 Еда за сегодня пустая. Запиши, пока помнишь.",
  "food only",
);
assertEqual(
  reminderText({
    foodLogged: false,
    gymDone: false,
    nextTemplateName: "День 1",
  }),
  "🍽 Еда за сегодня пустая. Запиши, пока помнишь.\n🏋️ Тренировка «День 1» ещё не закрыта. Допиши сейчас или оставь на завтра.",
  "food and circle",
);
assertEqual(
  reminderText({
    foodLogged: false,
    gymDone: true,
    gymClosed: false,
    nextTemplateName: "День 1",
    early: true,
  }),
  "🍽 Еда за сегодня пустая. Запиши, пока помнишь.\n🏋️ Тренировка «День 1» ещё не закрыта. Допиши сейчас или оставь на завтра.",
  "first evenings nag food and the queued gym even on rest",
);
assertEqual(
  reminderText({
    foodLogged: true,
    gymDone: true,
    gymClosed: true,
    nextTemplateName: "День 1",
    early: true,
  }),
  "",
  "first evening stays quiet when the day is done",
);

const authorized = isCronAuthorized(
  new Request("https://example.test", {
    headers: { authorization: "Bearer secret" },
  }),
  "secret",
);
assertEqual(authorized, true, "bearer matches");
assertEqual(
  isCronAuthorized(
    new Request("https://example.test", {
      headers: { authorization: "Bearer other" },
    }),
    "secret",
  ),
  false,
  "bearer mismatch",
);
assertEqual(
  isCronAuthorized(new Request("https://example.test"), "secret"),
  false,
  "missing header",
);
assertEqual(
  isCronAuthorized(
    new Request("https://example.test", {
      headers: { authorization: "Bearer secret" },
    }),
    undefined,
  ),
  false,
  "missing secret fails closed",
);

assertEqual(
  composeReminderMessage(
    "🍽 Еда за сегодня пустая. Запиши, пока помнишь.",
    "За 14 дней:\nБелок в цели (≥95%): 5 из 7 дней.",
  ),
  "🍽 Еда за сегодня пустая. Запиши, пока помнишь.\n\nЗа 14 дней:\nБелок в цели (≥95%): 5 из 7 дней.",
  "sunday recap sits under the nag",
);
assertEqual(
  eveningNoticeSkipped({ nag: "", proteinGap: false, hasSunday: false }),
  true,
  "a closed day sends nothing",
);
assertEqual(
  eveningNoticeSkipped({ nag: "", proteinGap: false, hasSunday: true }),
  false,
  "sunday card still goes out",
);
assertEqual(
  eveningNoticeSkipped({ nag: "", proteinGap: true, hasSunday: false }),
  false,
  "protein gap still sends the evening card",
);
assertEqual(
  eveningNoticeSkipped({
    nag: "🍽 Еда за сегодня пустая. Запиши, пока помнишь.",
    proteinGap: false,
    hasSunday: false,
  }),
  false,
  "empty food still sends",
);
assertEqual(
  composeReminderMessage(null, "За 14 дней:\nЗал: 4."),
  "За 14 дней:\nЗал: 4.",
  "recap alone when the day is already logged",
);
assertEqual(composeReminderMessage(null, null), null, "nothing to send");
assertEqual(
  composeEveningMessage(
    "🍽 Еда за сегодня пустая. Запиши, пока помнишь.",
    null,
    reminderDayCard({
      protein: 142,
      targetProtein: 150,
      kcal: 2100,
      gym: "gym",
    }),
  ),
  `🍽 Еда за сегодня пустая. Запиши, пока помнишь.\n\nБелок ${formatMacro(142)} из ${formatMacro(150)} г · ещё ${formatMacro(8)}\n${formatKcal(2100)} ккал\nЗал был`,
  "evening text keeps the nag and the day card",
);
assertEqual(
  composeEveningMessage(
    null,
    null,
    reminderDayCard({
      protein: 0,
      targetProtein: 0,
      kcal: 0,
      gym: "rest",
    }),
  ),
  `Белок ${formatMacro(0)} г\n${formatKcal(0)} ккал\nОтдых`,
  "day card still sends without a nag",
);
assertEqual(
  reminderDayCard({
    protein: 142,
    targetProtein: 150,
    kcal: 2100,
    gym: "gym",
  }),
  `Белок ${formatMacro(142)} из ${formatMacro(150)} г · ещё ${formatMacro(8)}\n${formatKcal(2100)} ккал\nЗал был`,
  "day card shows protein against the goal",
);
assertEqual(
  reminderDayCard({
    protein: 218.8,
    fat: 85,
    carbs: 140,
    kcal: 1936,
    targetProtein: 200,
    targetFat: 70,
    targetCarbs: 180,
    targetKcal: 2200,
    gym: "rest",
    nextName: "Ноги",
  }),
  [
    `Белок ${formatMacro(218.8)} из ${formatMacro(200)} г`,
    `Жир ${formatMacro(85)} из ${formatMacro(70)} г · +${formatMacro(15)}`,
    `Углеводы ${formatMacro(140)} из ${formatMacro(180)} г · ещё ${formatMacro(40)}`,
    `${formatKcal(1936)} из ${formatKcal(2200)} ккал · ещё ${formatKcal(264)}`,
    "Отдых · дальше «Ноги»",
  ].join("\n"),
  "logged rest day keeps surplus protein clean and flags real fat/carbs/kcal gaps",
);
assertEqual(
  reminderDayCard({
    protein: 150,
    fat: 70,
    carbs: 180,
    kcal: 2200,
    targetProtein: 150,
    targetFat: 70,
    targetCarbs: 180,
    targetKcal: 2200,
    gym: "gym",
    gymName: "День 1",
    nextName: "День 2",
  }),
  [
    `Белок ${formatMacro(150)} из ${formatMacro(150)} г`,
    `Жир ${formatMacro(70)} из ${formatMacro(70)} г`,
    `Углеводы ${formatMacro(180)} из ${formatMacro(180)} г`,
    `${formatKcal(2200)} из ${formatKcal(2200)} ккал`,
    "Зал был «День 1» · дальше «День 2»",
  ].join("\n"),
  "a hit day names the gym and what is next",
);
assertEqual(
  reminderDayCard({
    protein: 0,
    fat: 0,
    carbs: 0,
    kcal: 0,
    targetProtein: 200,
    targetFat: 70,
    targetCarbs: 180,
    targetKcal: 2200,
    gym: "rest",
    nextName: "День 1",
  }),
  `Белок ${formatMacro(0)} из ${formatMacro(200)} г\n${formatKcal(0)} из ${formatKcal(2200)} ккал\nОтдых · дальше «День 1»`,
  "empty day keeps the targets without a gap wall",
);
assertEqual(
  reminderDayCard({
    protein: 142,
    kcal: 2180,
    targetProtein: 150,
    targetKcal: 2200,
    gym: "none",
    nextName: "День 1",
  }),
  `Белок ${formatMacro(142)} из ${formatMacro(150)} г · ещё ${formatMacro(8)}\n${formatKcal(2180)} из ${formatKcal(2200)} ккал\nЗала не было`,
  "open gym stays in the nag, small kcal gap stays quiet",
);
assertEqual(
  reminderDayCard({
    protein: 0,
    targetProtein: 0,
    kcal: 0,
    gym: "rest",
  }),
  `Белок ${formatMacro(0)} г\n${formatKcal(0)} ккал\nОтдых`,
  "day card without a goal stays plain",
);
assertEqual(
  weekRecapText(["Белок в цели (≥95%): 12 из 14 дней.", "Смотри ужин."]),
  "За 14 дней:\nБелок в цели (≥95%): 12 из 14 дней.",
  "only scoreboard lines",
);
assertEqual(weekRecapText(["Смотри ужин."]), null, "no scoreboard skips recap");

const vercel = JSON.parse(
  readFileSync(join(process.cwd(), "vercel.json"), "utf8"),
) as { crons?: Array<{ path?: string; schedule?: string }> };
assertEqual(vercel.crons?.length, 25, "hourly reminders plus weekly digest");
for (let hour = 0; hour < 24; hour += 1) {
  assertEqual(
    vercel.crons?.[hour]?.path,
    "/api/cron/reminders",
    `path ${hour}`,
  );
  assertEqual(
    vercel.crons?.[hour]?.schedule,
    `0 ${hour} * * *`,
    `hour ${hour}`,
  );
}
assertEqual(
  vercel.crons?.[24]?.path,
  "/api/cron/author-digest",
  "weekly author digest path",
);
assertEqual(
  vercel.crons?.[24]?.schedule,
  "0 9 * * 1",
  "weekly author digest schedule",
);

console.log("telegram reminders ok");
