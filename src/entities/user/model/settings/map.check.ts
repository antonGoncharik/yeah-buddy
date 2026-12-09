import {
  toFormState,
  toPayload,
  withRecountedProtein,
} from "../settings-form-state";
import type { UserSettings } from "../user-types";
import {
  mapSettings,
  parseStoredGoal,
  parseStoredSex,
  parseStoredTrainingAge,
} from "./map";

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  if (actual !== expected) {
    throw new Error(
      `${label}: got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`,
    );
  }
}

assertEqual(parseStoredSex("male"), "male", "sex male");
assertEqual(parseStoredSex("female"), "female", "sex female");
assertEqual(parseStoredSex("other"), null, "sex unknown");
assertEqual(parseStoredSex(null), null, "sex null");
assertEqual(parseStoredGoal("keep"), "keep", "goal keep");
assertEqual(parseStoredGoal("bulk"), null, "goal unknown");
assertEqual(parseStoredTrainingAge("year"), "year", "age year");
assertEqual(parseStoredTrainingAge("pro"), null, "age unknown");

const row = {
  user_id: "u1",
  rest_protein: 120,
  rest_fat: 70,
  rest_carbs: 200,
  training_protein: 120,
  training_fat: 70,
  training_carbs: 250,
  onboarding_completed_at: null,
  reminders_enabled: true,
  timezone: "Europe/Moscow",
  training_years: null,
  sex: "male",
  goal: "keep",
  training_age: "year",
  granted_programs: [],
  gym_enabled: true,
  height_cm: null,
  birth_year: null,
  activity_level: null,
  goal_pace: null,
  reminder_hour: 21,
  weekly_digest_enabled: true,
  monthly_report_enabled: true,
  pr_push_enabled: true,
  weigh_in_enabled: true,
  streak_reminder_enabled: true,
  quiet_from: null,
  quiet_to: null,
  review_cooldown_until: null,
  energy_goal_dismissed_kcal: null,
  meal_template_fill_prompt_dismissed: false,
  updated_at: "2026-01-01",
};

const settings = mapSettings(row);
assertEqual(settings.sex, "male", "map sex");
assertEqual(settings.goal, "keep", "map goal");
assertEqual(settings.training_age, "year", "map training_age");
assertEqual(
  settings.morning_session_enabled,
  true,
  "a morning plan saved before the column stays on",
);
assertEqual(
  settings.gym_nudge_enabled,
  true,
  "a gym nudge saved before the column stays on",
);
const noticesOff = mapSettings({
  ...row,
  weekly_digest_enabled: false,
  monthly_report_enabled: false,
  pr_push_enabled: false,
  weigh_in_enabled: false,
  streak_reminder_enabled: false,
  morning_session_enabled: false,
  gym_nudge_enabled: false,
});
assertEqual(
  noticesOff.weekly_digest_enabled,
  false,
  "monday digest can be off",
);
assertEqual(
  noticesOff.monthly_report_enabled,
  false,
  "monthly report can be off",
);
assertEqual(
  noticesOff.pr_push_enabled,
  false,
  "post-workout record can be off",
);
assertEqual(noticesOff.weigh_in_enabled, false, "weigh-in can be off");
assertEqual(
  noticesOff.streak_reminder_enabled,
  false,
  "food streak can be off",
);
assertEqual(
  noticesOff.morning_session_enabled,
  false,
  "morning plan can be off",
);
assertEqual(noticesOff.gym_nudge_enabled, false, "gym nudge can be off");
assertEqual(noticesOff.reminders_enabled, true, "evening notice stays on");

const form = toFormState(settings);
assertEqual(form.sex, "male", "form sex");
assertEqual(form.goal, "keep", "form goal");
assertEqual(form.training_age, "year", "form training_age");

const payload = toPayload(form, 2026);
assert(payload != null, "payload ok");
assertEqual(payload?.sex, "male", "payload sex");
assertEqual(payload?.goal, "keep", "payload goal");
assertEqual(payload?.training_age, "year", "payload training_age");
assertEqual(payload?.height_cm, null, "empty height stays empty");
assertEqual(payload?.birth_year, null, "empty age stays empty");

const aged = toFormState(
  { ...settings, height_cm: 180, birth_year: 1990 },
  2026,
);
assertEqual(aged.age, "36", "settings shows age");
const agedPayload = toPayload(aged, 2026);
assertEqual(agedPayload?.height_cm, 180, "height roundtrip");
assertEqual(agedPayload?.birth_year, 1990, "age roundtrip");
assertEqual(
  toPayload({ ...aged, age: "3" }, 2026),
  null,
  "impossible age blocks save",
);
assertEqual(
  toPayload({ ...aged, height_cm: "10" }, 2026),
  null,
  "impossible height blocks save",
);

const recounted = withRecountedProtein(form, 80);
assert(recounted != null, "recount exists");
assertEqual(recounted?.rest_protein, "145", "recount protein rest");
assertEqual(recounted?.training_protein, "145", "recount protein training");
assertEqual(recounted?.rest_fat, "70", "recount fat from weight");
assertEqual(recounted?.rest_carbs, "360", "recount carbs fill kcal");
assertEqual(recounted?.training_carbs, "410", "recount training carbs");
assertEqual(recounted?.training_age, "year", "recount keeps training_age");

const noWeight: UserSettings = { ...settings, sex: null };
assertEqual(
  withRecountedProtein(toFormState(noWeight), 80),
  null,
  "no sex → no recount",
);

console.log("settings sex goal ok");
