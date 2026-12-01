import { previousIsoDate } from "@/entities/day/@x/workout";
import { shiftIsoDate, weekStartMonday } from "@/shared/lib/calendar";
import { createSupabaseServerClient } from "@/shared/lib/supabase/index.server";

import { getCurrentMacroState } from "./macros";
import { mapWorkoutSession } from "./map-rows";
import { getLastTemplateId, pickNextTemplate, templateAfter } from "./rotation";
import { buildDateRange, projectWorkoutSchedule } from "./schedule";
import {
  listScheduleOverridesInRange,
  listSessionsStatusInRange,
} from "./schedule-store";
import {
  countCompletedSessions,
  getLastCompletedDateBefore,
  listSessionHistory,
} from "./session-history";
import { templateNamesById } from "./session-names";
import { ensureWorkoutSettings } from "./settings";
import { listTemplates } from "./templates";
import type {
  RecentWorkoutSession,
  TodayWorkoutState,
  WorkoutSession,
} from "./types/session";

export async function listSessionsOnDate(
  userId: string,
  date: string,
): Promise<WorkoutSession[]> {
  const supabase = createSupabaseServerClient();
  const result = await supabase
    .from("workout_sessions")
    .select("*")
    .eq("user_id", userId)
    .eq("session_date", date)
    .order("created_at", { ascending: true });

  if (result.error) {
    throw result.error;
  }

  return (result.data ?? []).map((row) =>
    mapWorkoutSession(row as Record<string, unknown>),
  );
}

export async function getSessionOnDate(
  userId: string,
  date: string,
): Promise<WorkoutSession | null> {
  const sessions = await listSessionsOnDate(userId, date);
  return sessions[0] ?? null;
}

export async function getSession(
  userId: string,
  id: string,
): Promise<WorkoutSession | null> {
  const supabase = createSupabaseServerClient();
  const result = await supabase
    .from("workout_sessions")
    .select("*")
    .eq("user_id", userId)
    .eq("id", id)
    .maybeSingle();

  if (result.error) {
    throw result.error;
  }

  if (!result.data) {
    return null;
  }

  return mapWorkoutSession(result.data as Record<string, unknown>);
}

export async function getTodayWorkoutState(
  userId: string,
  date: string,
): Promise<TodayWorkoutState> {
  const scheduleStart = weekStartMonday(date);
  const scheduleEnd = shiftIsoDate(scheduleStart, 27);
  // Everything that does not depend on another answer goes out at once:
  // the hub used to wait on a dozen sequential round-trips.
  const [
    settings,
    onDate,
    macro,
    templates,
    yesterdayGym,
    unfinished,
    recent,
    completed_sessions,
    last_completed_before,
    scheduleOverrides,
    scheduleSessions,
  ] = await Promise.all([
    ensureWorkoutSettings(userId),
    listSessionsOnDate(userId, date),
    getCurrentMacroState(userId),
    listTemplates(userId),
    getSessionOnDate(userId, previousIsoDate(date)),
    listUnfinishedGym(userId, date),
    listSessionHistory(userId, {
      limit: 5,
      statuses: ["completed"],
    }).then((page) => page.items),
    countCompletedSessions(userId),
    getLastCompletedDateBefore(userId, date),
    listScheduleOverridesInRange(userId, scheduleStart, scheduleEnd),
    listSessionsStatusInRange(userId, scheduleStart, scheduleEnd),
  ]);

  const gym = onDate[0] ?? null;
  const active = templates.filter((template) => template.is_active);
  const lastTemplateId = await getLastTemplateId(
    userId,
    macro.phase?.id ?? null,
  );
  const allTemplateNames = new Map(
    templates.map((template) => [template.id, template.name]),
  );
  const scheduleDays = projectWorkoutSchedule({
    dates: buildDateRange(scheduleStart, scheduleEnd),
    today: date,
    trainingWeekdays: settings.training_weekdays,
    overrides: scheduleOverrides,
    sessions: scheduleSessions,
    activeTemplates: active,
    allTemplateNames,
    skipTemplateIds: settings.skip_template_ids,
    lastCompletedTemplateId: lastTemplateId,
  });
  const todaySchedule = scheduleDays.find((item) => item.date === date) ?? null;
  const pinnedTodayTemplate =
    todaySchedule?.pinnedTemplateId != null
      ? (templates.find(
          (template) => template.id === todaySchedule.pinnedTemplateId,
        ) ?? null)
      : null;
  const nextTemplate =
    pinnedTodayTemplate ??
    pickNextTemplate(active, settings.skip_template_ids, lastTemplateId);
  const followingTemplate =
    nextTemplate && active.length > 1
      ? templateAfter(active, nextTemplate.id)
      : null;
  const sessionTemplate = gym?.template_id
    ? (templates.find((template) => template.id === gym.template_id) ?? null)
    : null;
  const hasExplicitTodayRule =
    todaySchedule?.source === "override_training" ||
    todaySchedule?.source === "override_rest" ||
    todaySchedule?.source === "session_completed" ||
    todaySchedule?.source === "session_planned";

  return {
    session: gym,
    next_template: nextTemplate,
    following_template:
      followingTemplate && followingTemplate.id !== nextTemplate?.id
        ? followingTemplate
        : null,
    session_template: sessionTemplate,
    unfinished,
    recent,
    can_unskip: settings.skip_template_ids.length > 0,
    queue_last_template_id: lastTemplateId,
    skip_template_ids: settings.skip_template_ids,
    can_backfill_yesterday: yesterdayGym == null,
    phase_circle: macro.phase_circle,
    phase_id: macro.phase?.id ?? null,
    completed_sessions,
    last_completed_before,
    training_weekdays: settings.training_weekdays,
    schedule_days: scheduleDays,
    scheduled_training: todaySchedule?.isTraining === true,
    schedule_managed:
      settings.training_weekdays.length > 0 || hasExplicitTodayRule,
  };
}

async function listUnfinishedGym(
  userId: string,
  exceptDate: string,
): Promise<RecentWorkoutSession[]> {
  const supabase = createSupabaseServerClient();
  const result = await supabase
    .from("workout_sessions")
    .select("*")
    .eq("user_id", userId)
    .eq("status", "planned")
    .neq("session_date", exceptDate)
    .order("session_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(10);

  if (result.error) {
    throw result.error;
  }

  const sessions = (result.data ?? []).map((row) =>
    mapWorkoutSession(row as Record<string, unknown>),
  );
  const names = await templateNamesById(
    userId,
    sessions.flatMap((session) =>
      session.template_id ? [session.template_id] : [],
    ),
  );

  return sessions.map((session) => ({
    session,
    template_name: session.template_id
      ? (names.get(session.template_id) ?? null)
      : null,
    summary: null,
    plan_hit: 0,
    plan_total: 0,
    close_kind: null,
  }));
}
