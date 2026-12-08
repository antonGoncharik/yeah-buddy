import { shiftIsoDate, weekStartMonday } from "@/shared/lib/calendar";
import { createSupabaseServerClient } from "@/shared/lib/supabase/index.server";

import { getCurrentMacroState } from "./macros";
import { parseSkipTemplateIds, parseTrainingWeekdays } from "./parse-formulas";
import { getLastTemplateId } from "./rotation";
import {
  buildDateRange,
  type ProjectedScheduleDay,
  projectWorkoutSchedule,
  type WorkoutScheduleOverride,
  type WorkoutScheduleState,
} from "./schedule";
import { ensureWorkoutSettings } from "./settings";
import { listTemplates } from "./templates";
import type { SessionStatus } from "./types/core";

function mapOverrideRow(row: Record<string, unknown>): WorkoutScheduleOverride {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    scheduled_date: String(row.scheduled_date),
    state: row.state === "rest" ? "rest" : "training",
    template_id:
      typeof row.template_id === "string" && row.template_id.length > 0
        ? row.template_id
        : null,
    updated_at: String(row.updated_at),
  };
}

export async function listScheduleOverridesInRange(
  userId: string,
  startDate: string,
  endDate: string,
): Promise<WorkoutScheduleOverride[]> {
  const supabase = createSupabaseServerClient();
  const result = await supabase
    .from("workout_schedule_overrides")
    .select("*")
    .eq("user_id", userId)
    .gte("scheduled_date", startDate)
    .lte("scheduled_date", endDate)
    .order("scheduled_date", { ascending: true });

  if (result.error) {
    if (result.error.code === "42P01" || result.error.code === "PGRST205") {
      return [];
    }
    throw result.error;
  }

  return (result.data ?? []).map((row) =>
    mapOverrideRow(row as Record<string, unknown>),
  );
}

export async function listSessionsStatusInRange(
  userId: string,
  startDate: string,
  endDate: string,
): Promise<
  Array<{
    session_date: string;
    status: SessionStatus;
    template_id: string | null;
  }>
> {
  const supabase = createSupabaseServerClient();
  const result = await supabase
    .from("workout_sessions")
    .select("session_date, status, template_id")
    .eq("user_id", userId)
    .gte("session_date", startDate)
    .lte("session_date", endDate)
    .order("created_at", { ascending: true });

  if (result.error) {
    throw result.error;
  }

  return (result.data ?? []).map((row) => ({
    session_date: String(row.session_date),
    status:
      row.status === "completed"
        ? "completed"
        : row.status === "skipped"
          ? "skipped"
          : "planned",
    template_id:
      typeof row.template_id === "string" && row.template_id.length > 0
        ? row.template_id
        : null,
  }));
}

export async function upsertScheduleOverride(
  userId: string,
  input: {
    scheduled_date: string;
    state: WorkoutScheduleState;
    template_id?: string | null;
  },
): Promise<WorkoutScheduleOverride> {
  const supabase = createSupabaseServerClient();
  const templateId =
    input.state === "training" && input.template_id ? input.template_id : null;

  const result = await supabase
    .from("workout_schedule_overrides")
    .upsert(
      {
        user_id: userId,
        scheduled_date: input.scheduled_date,
        state: input.state,
        template_id: templateId,
      },
      { onConflict: "user_id,scheduled_date" },
    )
    .select("*")
    .single();

  if (result.error || !result.data) {
    throw result.error ?? new Error("Не удалось сохранить день расписания.");
  }

  return mapOverrideRow(result.data as Record<string, unknown>);
}

export async function deleteScheduleOverride(
  userId: string,
  scheduledDate: string,
): Promise<void> {
  const supabase = createSupabaseServerClient();
  const result = await supabase
    .from("workout_schedule_overrides")
    .delete()
    .eq("user_id", userId)
    .eq("scheduled_date", scheduledDate);

  if (result.error) {
    throw result.error;
  }
}

export async function postponeScheduledWorkout(
  userId: string,
  fromDate: string,
  toDate: string,
  templateId?: string | null,
): Promise<void> {
  await Promise.all([
    upsertScheduleOverride(userId, {
      scheduled_date: fromDate,
      state: "rest",
      template_id: null,
    }),
    upsertScheduleOverride(userId, {
      scheduled_date: toDate,
      state: "training",
      template_id: templateId ?? null,
    }),
  ]);
}

export async function loadProjectedScheduleRange(
  userId: string,
  input: {
    today: string;
    startDate: string;
    endDate: string;
  },
): Promise<{
  training_weekdays: number[];
  days: ProjectedScheduleDay[];
}> {
  // Always include from today if endDate >= today so the rolling queue cursor starts accurately at today.
  const projectionStart =
    input.startDate > input.today ? input.today : input.startDate;
  const [settings, macro, templates, overrides, sessions] = await Promise.all([
    ensureWorkoutSettings(userId),
    getCurrentMacroState(userId),
    listTemplates(userId),
    listScheduleOverridesInRange(userId, projectionStart, input.endDate),
    listSessionsStatusInRange(userId, projectionStart, input.endDate),
  ]);

  const lastCompletedTemplateId = await getLastTemplateId(
    userId,
    macro.phase?.id ?? null,
  );
  const activeTemplates = templates.filter((item) => item.is_active);
  const allTemplateNames = new Map(
    templates.map((item) => [item.id, item.name]),
  );
  const fullDates = buildDateRange(projectionStart, input.endDate);
  const projected = projectWorkoutSchedule({
    dates: fullDates,
    today: input.today,
    trainingWeekdays: settings.training_weekdays,
    overrides,
    sessions,
    activeTemplates,
    allTemplateNames,
    skipTemplateIds: settings.skip_template_ids,
    lastCompletedTemplateId,
  });

  return {
    training_weekdays: settings.training_weekdays,
    days: projected.filter(
      (day) => day.date >= input.startDate && day.date <= input.endDate,
    ),
  };
}

export async function resolveScheduledDayPlan(
  userId: string,
  date: string,
  today: string,
): Promise<{
  managed: boolean;
  isTraining: boolean;
  templateId: string | null;
}> {
  const start = date < today ? date : weekStartMonday(today);
  const end = date > shiftIsoDate(today, 14) ? date : shiftIsoDate(today, 14);
  const { training_weekdays, days } = await loadProjectedScheduleRange(userId, {
    today,
    startDate: start,
    endDate: end,
  });
  const target = days.find((item) => item.date === date) ?? null;
  if (!target) {
    return {
      managed: training_weekdays.length > 0,
      isTraining: false,
      templateId: null,
    };
  }
  const hasExplicitSource =
    target.source === "override_training" ||
    target.source === "override_rest" ||
    target.source === "session_completed" ||
    target.source === "session_planned";

  return {
    managed: training_weekdays.length > 0 || hasExplicitSource,
    isTraining: target.isTraining,
    templateId: target.templateId,
  };
}

/**
 * Today's projected plan, read-only. Does not create workout settings:
 * a missing row is an empty rhythm, not a default insert.
 */
export async function readTodayScheduleDay(
  userId: string,
  date: string,
): Promise<ProjectedScheduleDay | null> {
  const supabase = createSupabaseServerClient();
  const [settings, templatesResult, overrides, sessions, phase] =
    await Promise.all([
      supabase
        .from("workout_settings")
        .select("training_weekdays, skip_template_ids, formulas")
        .eq("user_id", userId)
        .maybeSingle(),
      supabase
        .from("workout_templates")
        .select("id, name, is_active")
        .eq("user_id", userId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      listScheduleOverridesInRange(userId, date, date),
      listSessionsStatusInRange(userId, date, date),
      supabase
        .from("workout_phases")
        .select("id")
        .eq("user_id", userId)
        .eq("status", "current")
        .maybeSingle(),
    ]);

  if (settings.error) {
    throw settings.error;
  }
  if (templatesResult.error) {
    throw templatesResult.error;
  }
  if (phase.error) {
    throw phase.error;
  }

  const settingsRow =
    settings.data && typeof settings.data === "object"
      ? (settings.data as Record<string, unknown>)
      : null;
  const templates = (templatesResult.data ?? []).flatMap((row) => {
    if (typeof row.id !== "string" || typeof row.name !== "string") {
      return [];
    }
    return [
      {
        id: row.id,
        name: row.name,
        active: Boolean(row.is_active),
      },
    ];
  });
  const phaseId =
    phase.data && typeof phase.data.id === "string" ? phase.data.id : null;
  const lastCompletedTemplateId = await getLastTemplateId(userId, phaseId);
  const [day] = projectWorkoutSchedule({
    dates: [date],
    today: date,
    trainingWeekdays: settingsRow ? parseTrainingWeekdays(settingsRow) : [],
    overrides,
    sessions,
    activeTemplates: templates
      .filter((item) => item.active)
      .map((item) => ({ id: item.id, name: item.name })),
    allTemplateNames: new Map(templates.map((item) => [item.id, item.name])),
    skipTemplateIds: settingsRow ? parseSkipTemplateIds(settingsRow) : [],
    lastCompletedTemplateId,
  });

  return day ?? null;
}
