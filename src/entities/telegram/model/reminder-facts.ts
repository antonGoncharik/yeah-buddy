import { shiftIsoDate } from "@/entities/day/@x/telegram";
import { listDaysInRange } from "@/entities/day/@x/telegram/index.server";

import {
  FOOD_LOG_STREAK_WINDOW,
  priorFoodLogDays,
} from "@/entities/retention/@x/telegram";
import { getUserSettings } from "@/entities/user/@x/telegram/index.server";

import { templateAfter } from "@/entities/workout/@x/telegram/index.server";

import { createSupabaseServerClient } from "@/shared/lib/supabase/index.server";

export async function dateIsTrainingDay(
  userId: string,
  date: string,
): Promise<boolean | null> {
  const supabase = createSupabaseServerClient();
  const result = await supabase
    .from("days")
    .select("is_training_day")
    .eq("user_id", userId)
    .eq("date", date)
    .maybeSingle();

  if (result.error) {
    throw result.error;
  }

  if (!result.data) {
    return null;
  }

  return result.data.is_training_day === true;
}

export async function dateHasFoodRecord(
  userId: string,
  date: string,
): Promise<boolean> {
  const supabase = createSupabaseServerClient();
  const result = await supabase
    .from("days")
    .select("id, meals!inner(id, meal_items!inner(id))")
    .eq("user_id", userId)
    .eq("date", date)
    .limit(1)
    .maybeSingle();

  if (result.error) {
    throw result.error;
  }

  return result.data != null;
}

export async function datePriorFoodLogDays(
  userId: string,
  date: string,
): Promise<number> {
  const start = shiftIsoDate(date, -(FOOD_LOG_STREAK_WINDOW + 21));
  const [days, settings] = await Promise.all([
    listDaysInRange(userId, start, date),
    getUserSettings(userId),
  ]);
  const pause =
    settings?.pause_from && settings.pause_until
      ? { from: settings.pause_from, until: settings.pause_until }
      : null;
  return priorFoodLogDays(days, date, pause);
}

export async function dateShareSnapshot(
  userId: string,
  date: string,
): Promise<{
  protein: number;
  fat: number;
  carbs: number;
  kcal: number;
  targetProtein: number;
  targetFat: number;
  targetCarbs: number;
  targetKcal: number;
} | null> {
  const days = await listDaysInRange(userId, date, date);
  const day = days[0];
  if (!day) {
    return null;
  }

  return {
    protein: day.fact_protein,
    fat: day.fact_fat,
    carbs: day.fact_carbs,
    kcal: day.fact_kcal,
    targetProtein: day.target_protein,
    targetFat: day.target_fat,
    targetCarbs: day.target_carbs,
    targetKcal: day.target_kcal,
  };
}

export async function nextCircleName(userId: string): Promise<string | null> {
  const supabase = createSupabaseServerClient();
  const templatesResult = await supabase
    .from("workout_templates")
    .select("id, name, sort_order")
    .eq("user_id", userId)
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (templatesResult.error) {
    throw templatesResult.error;
  }

  const templates = (templatesResult.data ?? []).flatMap((row) => {
    const record = row as Record<string, unknown>;
    if (typeof record.id !== "string" || typeof record.name !== "string") {
      return [];
    }
    return [{ id: record.id, name: record.name }];
  });
  if (templates.length === 0) {
    return null;
  }

  const skipped = new Set(await skipTemplateIds(userId));
  const lastId = await lastCompletedTemplateId(userId);
  let current = templateAfter(templates, lastId);

  for (let step = 0; step < templates.length; step += 1) {
    if (!current) {
      return templates[0]?.name ?? null;
    }
    if (!skipped.has(current.id)) {
      return current.name;
    }
    current = templateAfter(templates, current.id);
  }

  return templates[0]?.name ?? null;
}

async function skipTemplateIds(userId: string): Promise<string[]> {
  const supabase = createSupabaseServerClient();
  const result = await supabase
    .from("workout_settings")
    .select("skip_template_ids")
    .eq("user_id", userId)
    .maybeSingle();

  if (result.error) {
    throw result.error;
  }

  const raw = result.data?.skip_template_ids;
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw.filter((id): id is string => typeof id === "string");
}

async function lastCompletedTemplateId(userId: string): Promise<string | null> {
  const supabase = createSupabaseServerClient();
  const phase = await supabase
    .from("workout_phases")
    .select("id")
    .eq("user_id", userId)
    .eq("status", "current")
    .maybeSingle();

  if (phase.error) {
    throw phase.error;
  }

  let query = supabase
    .from("workout_sessions")
    .select("template_id")
    .eq("user_id", userId)
    .eq("status", "completed")
    .not("template_id", "is", null)
    .order("session_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(1);

  if (typeof phase.data?.id === "string") {
    query = query.eq("phase_id", phase.data.id);
  }

  const last = await query.maybeSingle();
  if (last.error) {
    throw last.error;
  }

  return typeof last.data?.template_id === "string"
    ? last.data.template_id
    : null;
}
