import { consumePauseLighten } from "@/entities/retention/@x/workout/index.server";

import { createSupabaseServerClient } from "@/shared/lib/supabase/index.server";

import { exerciseKind } from "./exercise-kind";
import { listTracksByExercise } from "./exercise-tracks";
import { listExercises } from "./exercises";
import { listCurrentPhaseMaxes } from "./macros";
import { mapSessionExercise } from "./map-rows";
import { loadLastWorkWeights } from "./session-last-weights";
import { getPhase } from "./session-work-load";
import { ensureWorkoutSettings } from "./settings";
import {
  plannedSetsForSlot,
  slotFor,
  slotNeedsFeel,
  slotNeedsMax,
  slotNeedsTrack,
} from "./slot-plan";
import { getTemplate } from "./templates";
import { trackCurrentWeight } from "./track-line";
import type { Exercise, WorkoutFormulas } from "./types/core";
import type { WorkoutTemplateDetail } from "./types/macro";
import type { ExerciseTrack, SlotPlan } from "./types/plan";
import type { WorkoutSession } from "./types/session";

export interface PlanContext {
  formulas: WorkoutFormulas;
  phaseKey: string | null;
  maxByExercise: Map<string, number>;
  trackByExercise: Map<string, ExerciseTrack>;
  feelWeightByExercise: Map<string, number>;
}

export async function ensureSessionPlan(
  userId: string,
  session: WorkoutSession,
) {
  const supabase = createSupabaseServerClient();
  const existing = await supabase
    .from("session_exercises")
    .select("id")
    .eq("user_id", userId)
    .eq("session_id", session.id)
    .limit(1);

  if (existing.error) {
    throw existing.error;
  }

  if ((existing.data ?? []).length > 0) {
    if (session.status === "planned") {
      await consumePauseLighten(userId, session.id);
    }
    return;
  }

  const template = session.template_id
    ? await getTemplate(userId, session.template_id)
    : null;
  if (!template) {
    return;
  }

  const ctx = await loadPlanContext(userId, session, template);

  for (let index = 0; index < template.exercises.length; index += 1) {
    const exercise = template.exercises[index];
    const slotEntry = template.slots.find(
      (item) => item.exercise_id === exercise.id,
    );
    await insertSessionExercise(
      userId,
      session,
      exercise,
      slotFor(template.slots, exercise.id),
      (index + 1) * 10,
      ctx,
      slotEntry?.superset_group ?? null,
    );
  }

  if (session.status === "planned") {
    await consumePauseLighten(userId, session.id);
  }
}

/** Everything the planner needs for a session: weights, lines, scheme. */
export async function loadPlanContext(
  userId: string,
  session: WorkoutSession,
  template: WorkoutTemplateDetail | null,
): Promise<PlanContext> {
  const exerciseIds = template?.exercises.map((exercise) => exercise.id) ?? [];
  const feelIds =
    template?.exercises
      .filter((exercise) => slotNeedsFeel(slotFor(template.slots, exercise.id)))
      .map((exercise) => exercise.id) ?? [];

  const [phaseMaxes, catalog, settings, phase, tracks, feelWeights] =
    await Promise.all([
      session.phase_id
        ? listCurrentPhaseMaxes(userId, session.phase_id)
        : new Map<string, { max_weight: number }>(),
      listExercises(userId, "active"),
      ensureWorkoutSettings(userId),
      getPhase(userId, session.phase_id),
      listTracksByExercise(userId, exerciseIds),
      loadLastWorkWeights(userId, feelIds, session.id),
    ]);

  const maxByExercise = new Map<string, number>();
  for (const exercise of catalog) {
    const weight =
      phaseMaxes.get(exercise.id)?.max_weight ??
      exercise.current_max?.max_weight ??
      null;
    if (weight != null && weight > 0) {
      maxByExercise.set(exercise.id, weight);
    }
  }

  return {
    formulas: settings.formulas,
    phaseKey: phase?.phase_type ?? null,
    maxByExercise,
    trackByExercise: tracks,
    feelWeightByExercise: feelWeights,
  };
}

/** Returns false when the slot cannot be planned yet (no weight or line). */
export async function insertSessionExercise(
  userId: string,
  session: WorkoutSession,
  exercise: Exercise,
  plan: SlotPlan | null,
  sortOrder: number,
  ctx: PlanContext,
  supersetGroup: number | null = null,
): Promise<boolean> {
  const track = ctx.trackByExercise.get(exercise.id) ?? null;
  const maxWeight = ctx.maxByExercise.get(exercise.id) ?? null;
  const planned = plannedSetsForSlot(plan, {
    kind: exerciseKind(exercise.workout_type, session.workout_type),
    exercise,
    formulas: ctx.formulas,
    phaseKey: ctx.phaseKey,
    maxWeight,
    trackWeight: track ? trackCurrentWeight(track) : null,
    feelWeight: ctx.feelWeightByExercise.get(exercise.id) ?? null,
  });
  if (planned == null) {
    return false;
  }

  // Snapshot working kg only for this week's scheme.
  const usesTrack = track != null && slotNeedsTrack(plan, ctx.phaseKey);

  const supabase = createSupabaseServerClient();
  const inserted = await supabase
    .from("session_exercises")
    .insert({
      user_id: userId,
      session_id: session.id,
      exercise_id: exercise.id,
      sort_order: sortOrder,
      // Only percent-based slots are anchored to 1RM.
      max_weight: slotNeedsMax(plan, exercise, ctx.phaseKey) ? maxWeight : null,
      intensity: plan?.intensity ?? null,
      note: plan?.note ?? null,
      track_id: usesTrack && track ? track.id : null,
      track_step: usesTrack && track ? track.position : null,
      superset_group:
        supersetGroup != null && supersetGroup > 0 ? supersetGroup : null,
    })
    .select("*")
    .single();

  if (inserted.error || !inserted.data) {
    if (inserted.error?.code === "23505") {
      return false;
    }
    throw inserted.error ?? new Error("Session exercise insert failed");
  }

  const sessionExercise = mapSessionExercise(
    inserted.data as Record<string, unknown>,
  );
  if (planned.length === 0) {
    return true;
  }

  const setsInsert = await supabase.from("workout_sets").insert(
    planned.map((set) => ({
      user_id: userId,
      session_exercise_id: sessionExercise.id,
      set_type: set.set_type,
      set_number: set.set_number,
      planned_weight: set.planned_weight,
      planned_reps: set.planned_reps,
      planned_reps_to: set.planned_reps_to,
      planned_seconds: set.planned_seconds,
      planned_rir: set.planned_rir,
    })),
  );

  if (setsInsert.error) {
    throw setsInsert.error;
  }

  return true;
}
