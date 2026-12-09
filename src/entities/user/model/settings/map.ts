import {
  isOnboardingGoal,
  isOnboardingSex,
} from "@/entities/nutrition/@x/user";
import {
  isTrainingAge,
  parseGrantedPrograms,
} from "@/entities/workout/@x/user";
import { isRecord, toNumber } from "@/shared/api";
import { resolveTimeZone } from "@/shared/lib/calendar";
import type {
  UserActivityLevel,
  UserGoal,
  UserGoalPace,
  UserSettings,
  UserSex,
  UserTrainingAge,
} from "../user-types";
import { parseGymEnabled } from "./gym-mode";

export function mapSettings(row: Record<string, unknown>): UserSettings {
  return {
    user_id: String(row.user_id),
    rest_protein: toNumber(row.rest_protein),
    rest_fat: toNumber(row.rest_fat),
    rest_carbs: toNumber(row.rest_carbs),
    training_protein: toNumber(row.training_protein),
    training_fat: toNumber(row.training_fat),
    training_carbs: toNumber(row.training_carbs),
    onboarding_completed_at:
      typeof row.onboarding_completed_at === "string"
        ? row.onboarding_completed_at
        : null,
    reminders_enabled: row.reminders_enabled !== false,
    timezone: resolveTimeZone(
      typeof row.timezone === "string" ? row.timezone : null,
    ),
    training_years: parseStoredTrainingYears(row.training_years),
    sex: parseStoredSex(row.sex),
    goal: parseStoredGoal(row.goal),
    training_age: parseStoredTrainingAge(row.training_age),
    granted_programs: parseGrantedPrograms(row.granted_programs),
    meal_template_fill_prompt_dismissed:
      row.meal_template_fill_prompt_dismissed === true,
    energy_goal_dismissed_kcal: parseDismissedKcal(
      row.energy_goal_dismissed_kcal,
    ),
    gym_enabled: parseGymEnabled(row.gym_enabled),
    height_cm: parseStoredHeight(row.height_cm),
    birth_year: parseStoredBirthYear(row.birth_year),
    activity_level: parseStoredActivity(row.activity_level),
    goal_pace: parseStoredGoalPace(row.goal_pace),
    reminder_hour: parseReminderHour(row.reminder_hour),
    weekly_digest_enabled: row.weekly_digest_enabled !== false,
    monthly_report_enabled: row.monthly_report_enabled !== false,
    pr_push_enabled: row.pr_push_enabled !== false,
    weigh_in_enabled: row.weigh_in_enabled !== false,
    streak_reminder_enabled: row.streak_reminder_enabled !== false,
    morning_session_enabled: row.morning_session_enabled !== false,
    gym_nudge_enabled: row.gym_nudge_enabled !== false,
    quiet_from: parseQuietHour(row.quiet_from),
    quiet_to: parseQuietHour(row.quiet_to),
    review_cooldown_until:
      typeof row.review_cooldown_until === "string"
        ? row.review_cooldown_until
        : null,
    pause_from: parseIsoDate(row.pause_from),
    pause_until: parseIsoDate(row.pause_until),
    pause_return_pending: row.pause_return_pending === true,
    pause_lighten: row.pause_lighten === true,
    updated_at: String(row.updated_at),
  };
}

function parseIsoDate(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const date = value.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null;
}

function parseStoredHeight(value: unknown): number | null {
  const n = toNumber(value);
  return n > 0 ? n : null;
}

function parseStoredBirthYear(value: unknown): number | null {
  const year = toNumber(value);
  if (year < 1940 || year > 2015) {
    return null;
  }
  return Math.round(year);
}

function parseStoredActivity(value: unknown): UserActivityLevel | null {
  return value === "low" || value === "moderate" || value === "high"
    ? value
    : null;
}

function parseStoredGoalPace(value: unknown): UserGoalPace | null {
  return value === "slow" || value === "normal" || value === "fast"
    ? value
    : null;
}

function parseReminderHour(value: unknown): number {
  const hour = toNumber(value);
  if (hour >= 17 && hour <= 23) {
    return hour;
  }
  return 21;
}

export function parseStoredSex(value: unknown): UserSex | null {
  return isOnboardingSex(value) ? value : null;
}

export function parseStoredGoal(value: unknown): UserGoal | null {
  return isOnboardingGoal(value) ? value : null;
}

export function parseStoredTrainingAge(value: unknown): UserTrainingAge | null {
  return isTrainingAge(value) ? value : null;
}

export function parseUserSettings(value: unknown): UserSettings | null {
  if (!isRecord(value) || typeof value.user_id !== "string") {
    return null;
  }

  return mapSettings(value);
}

export function readSettingsPayload(data: unknown): UserSettings | null {
  return isRecord(data) ? parseUserSettings(data.settings) : null;
}

export function isOnboardingCompleted(settings: UserSettings): boolean {
  return settings.onboarding_completed_at != null;
}

export function parseDismissedKcal(value: unknown): number | null {
  if (value == null || value === "") {
    return null;
  }

  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 20_000) {
    return null;
  }

  return parsed;
}

function parseQuietHour(value: unknown): number | null {
  const hour = toNumber(value);
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    return null;
  }
  return hour;
}

export function parseStoredTrainingYears(value: unknown): number | null {
  if (value == null || value === "") {
    return null;
  }

  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 80) {
    return null;
  }

  return parsed;
}
