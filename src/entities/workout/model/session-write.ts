import { markDateAsTrainingIfExists } from "@/entities/day/@x/workout/index.server";
import { trackEvent } from "@/entities/growth/analytics/@x/workout/index.server";

import { createSupabaseServerClient } from "@/shared/lib/supabase/index.server";

import { cycleDrivesTracks } from "./cycle";
import { templateCanPlan } from "./hints";
import { getCurrentMacroState } from "./macros";
import { mapWorkoutSession } from "./map-rows";
import { toNullableString } from "./numbers";
import {
  type CreateSessionInput,
  type PatchSessionInput,
  SessionConflictError,
  SessionLockedError,
  TemplateEmptyError,
} from "./session-errors";
import { getSession, getSessionOnDate } from "./session-read";
import { loadSessionDetail } from "./session-work-load";
import { ensureWorkoutSettings } from "./settings";
import { getTemplate, TemplateNotFoundError } from "./templates";
import { applyTrackProgressOnComplete } from "./track-progress-apply";
import type { WorkoutKind } from "./types/core";
import type { WorkoutSession } from "./types/session";

interface InsertSessionInput {
  session_date: string;
  workout_type: WorkoutKind;
  template_id: string | null;
  macro_cycle_id: string | null;
  phase_id: string | null;
  note: string | null;
}

export async function createSession(
  userId: string,
  input: CreateSessionInput,
): Promise<WorkoutSession> {
  const existing = await getSessionOnDate(userId, input.session_date);
  if (existing) {
    throw new SessionConflictError();
  }

  const template = await getTemplate(userId, input.template_id);
  if (!template) {
    throw new TemplateNotFoundError();
  }

  if (!templateCanPlan(template)) {
    throw new TemplateEmptyError();
  }

  const macro = await getCurrentMacroState(userId);
  return insertSession(userId, {
    session_date: input.session_date,
    workout_type: template.kind,
    template_id: template.id,
    macro_cycle_id: macro.macro?.id ?? null,
    phase_id: macro.phase?.id ?? null,
    note: input.note ?? null,
  });
}

async function insertSession(
  userId: string,
  input: InsertSessionInput,
): Promise<WorkoutSession> {
  const supabase = createSupabaseServerClient();
  const inserted = await supabase
    .from("workout_sessions")
    .insert({
      user_id: userId,
      session_date: input.session_date,
      macro_cycle_id: input.macro_cycle_id,
      phase_id: input.phase_id,
      workout_type: input.workout_type,
      template_id: input.template_id,
      status: "planned",
      note: input.note,
    })
    .select("*")
    .single();

  if (inserted.error || !inserted.data) {
    if (inserted.error?.code === "23505") {
      throw new SessionConflictError();
    }
    throw inserted.error ?? new Error("Session insert failed");
  }

  await markDateAsTrainingIfExists(userId, input.session_date);
  await trackEvent(userId, "workout_started");

  return mapWorkoutSession(inserted.data as Record<string, unknown>);
}

export async function cancelSession(
  userId: string,
  id: string,
): Promise<boolean> {
  const current = await getSession(userId, id);
  if (!current) {
    return false;
  }

  if (current.status === "completed") {
    throw new SessionLockedError();
  }

  const supabase = createSupabaseServerClient();
  const deleted = await supabase
    .from("workout_sessions")
    .delete()
    .eq("user_id", userId)
    .eq("id", id);

  if (deleted.error) {
    throw deleted.error;
  }

  return true;
}

export async function patchSession(
  userId: string,
  id: string,
  input: PatchSessionInput,
): Promise<WorkoutSession | null> {
  const current = await getSession(userId, id);
  if (!current) {
    return null;
  }
  const feelFirstSet =
    current.status === "completed" &&
    current.feel == null &&
    input.feel != null &&
    input.feel !== undefined;

  const supabase = createSupabaseServerClient();
  const updated = await supabase
    .from("workout_sessions")
    .update({
      status: input.status ?? current.status,
      note:
        input.note === undefined ? current.note : toNullableString(input.note),
      ...(input.feel === undefined ? {} : { feel: input.feel }),
    })
    .eq("user_id", userId)
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (updated.error) {
    throw updated.error;
  }

  if (!updated.data) {
    return null;
  }

  const session = mapWorkoutSession(updated.data as Record<string, unknown>);
  if (feelFirstSet) {
    const detail = await loadSessionDetail(userId, session);
    const settings = await ensureWorkoutSettings(userId);
    if (!cycleDrivesTracks(settings.formulas.cycle)) {
      await applyTrackProgressOnComplete(userId, detail, input.feel ?? null);
    }
  }

  return session;
}
