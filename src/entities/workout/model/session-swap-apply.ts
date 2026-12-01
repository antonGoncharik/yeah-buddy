import { createSupabaseServerClient } from "@/shared/lib/supabase/index.server";

import { exerciseNameKey } from "./dedupe-exercises";
import { listTracksByExercise } from "./exercise-tracks";
import {
  ensureNamedExercise,
  getExercise,
  listExercises,
  listExercisesForMuscle,
} from "./exercises";
import { loadExerciseMuscleMeta } from "./muscle-load";
import { resolveExerciseMuscleWeights } from "./muscle-resolve";
import { MUSCLE_LABELS } from "./muscle-taxonomy";
import { adHocFeelPlan, resolveAdHocKind } from "./session-add";
import { loadLastWorkWeights } from "./session-last-weights";
import {
  insertSessionExercise,
  loadPlanContext,
  type PlanContext,
} from "./session-plan";
import {
  inferSwapEquipment,
  primaryMuscle,
  rankSwapOptions,
  starterCandidatesForMuscle,
  swapMode,
  swapPlanLine,
} from "./session-swap";
import type { SessionSwapOption } from "./session-swap-options";
import { loadSessionDetail } from "./session-work-load";
import { getSession } from "./sessions";
import { type PlannedSetRow, plannedSetsForSlot } from "./slot-plan";
import { STARTER_EXERCISES, type StarterExercise } from "./starter-exercises";
import { getTemplate } from "./templates";
import { trackCurrentWeight } from "./track-line";
import type { ExerciseWithMax, WorkoutKind } from "./types/core";
import type { MuscleId } from "./types/muscles";
import type { SessionDetail } from "./types/session";

const STARTER_SWAP_PREFIX = "starter:";

export async function listSessionSwaps(
  userId: string,
  sessionId: string,
  sessionExerciseId: string,
): Promise<{
  muscle: string | null;
  muscleId: MuscleId | null;
  options: SessionSwapOption[];
} | null> {
  const ready = await readySwap(userId, sessionId, sessionExerciseId);
  if (!ready) {
    return null;
  }
  const ranked = await rankedSwaps(
    userId,
    ready.session,
    ready.detail,
    ready.target.exercise_id,
  );
  const userOptions = await previewSwaps(userId, ready.session, ranked.options);
  const starterOptions: SessionSwapOption[] = ranked.starters.map(
    (starter) => ({
      exerciseId: `${STARTER_SWAP_PREFIX}${starter.name}`,
      name: starter.name,
      line:
        starter.workout_type === "static"
          ? "3 подхода · удержание"
          : "3×8–10 · по самочувствию",
      equipment: inferSwapEquipment(starter.name, starter.formula_preset),
      fromCatalog: true,
    }),
  );

  return {
    muscle: ranked.muscle,
    muscleId: ranked.muscleId,
    options: [...userOptions, ...starterOptions],
  };
}

export async function swapSessionExercise(
  userId: string,
  sessionId: string,
  sessionExerciseId: string,
  nextExerciseId: string,
): Promise<SessionDetail | null> {
  const ready = await readySwap(userId, sessionId, sessionExerciseId);
  if (!ready) {
    return null;
  }
  if (ready.session.status !== "planned") {
    throw new Error("Заменить упражнение можно только в открытой тренировке.");
  }
  const mode = swapMode(ready.target.sets);
  if (mode === "blocked") {
    throw new Error("Все рабочие подходы уже отмечены.");
  }

  const ranked = await rankedSwaps(
    userId,
    ready.session,
    ready.detail,
    ready.target.exercise_id,
  );

  let next: ExerciseWithMax | null = null;
  if (nextExerciseId.startsWith(STARTER_SWAP_PREFIX)) {
    const starterName = nextExerciseId.slice(STARTER_SWAP_PREFIX.length);
    const starter =
      ranked.starters.find((item) => item.name === starterName) ??
      STARTER_EXERCISES.find((item) => item.name === starterName) ??
      null;
    if (!starter) {
      throw new Error("Это упражнение на другую мышцу.");
    }
    const created = await ensureNamedExercise(userId, {
      name: starter.name,
      short_name: starter.short_name,
      category: starter.category,
      workout_type: starter.workout_type,
      unit: starter.workout_type === "static" ? "seconds" : "reps",
      weight_step: starter.weight_step,
      formula_preset: starter.formula_preset,
    });
    next = await getExercise(userId, created.id);
  } else {
    next = ranked.options.find((item) => item.id === nextExerciseId) ?? null;
  }

  if (!next) {
    throw new Error("Это упражнение на другую мышцу.");
  }

  const template = ready.session.template_id
    ? await getTemplate(userId, ready.session.template_id)
    : null;
  const ctx = await loadPlanContext(userId, ready.session, template);
  await attachOne(ctx, userId, ready.session.id, next.id);
  const kind = resolveAdHocKind(next.workout_type, ready.session.workout_type);
  const sortOrder =
    mode === "continue" ? ready.target.sort_order + 1 : ready.target.sort_order;
  const inserted =
    (await insertSessionExercise(
      userId,
      ready.session,
      next,
      null,
      sortOrder,
      ctx,
      ready.target.superset_group ?? null,
    )) ||
    (await insertSessionExercise(
      userId,
      ready.session,
      next,
      adHocFeelPlan(kind),
      sortOrder,
      ctx,
      ready.target.superset_group ?? null,
    ));
  if (!inserted) {
    throw new Error("Не получилось заменить упражнение.");
  }

  const supabase = createSupabaseServerClient();
  if (mode === "continue") {
    const openWork = ready.target.sets.filter(
      (set) => !set.is_completed && set.set_type === "work",
    ).length;
    await reshapeContinueSwapExercise(
      supabase,
      userId,
      sessionId,
      next.id,
      openWork,
    );
    const stale = ready.target.sets
      .filter((set) => !set.is_completed)
      .map((set) => set.id);
    if (stale.length > 0) {
      const removed = await supabase
        .from("workout_sets")
        .delete()
        .eq("user_id", userId)
        .in("id", stale);
      if (removed.error) {
        throw removed.error;
      }
    }
    return loadSessionDetail(userId, ready.session);
  }

  const deleted = await supabase
    .from("session_exercises")
    .delete()
    .eq("user_id", userId)
    .eq("session_id", sessionId)
    .eq("id", sessionExerciseId);
  if (deleted.error) {
    throw deleted.error;
  }

  return loadSessionDetail(userId, ready.session);
}

async function reshapeContinueSwapExercise(
  supabase: ReturnType<typeof createSupabaseServerClient>,
  userId: string,
  sessionId: string,
  exerciseId: string,
  keepWork: number,
) {
  const created = await supabase
    .from("session_exercises")
    .select("id, workout_sets(id, set_type, set_number)")
    .eq("user_id", userId)
    .eq("session_id", sessionId)
    .eq("exercise_id", exerciseId)
    .maybeSingle();
  if (created.error) {
    throw created.error;
  }
  const sets = Array.isArray(created.data?.workout_sets)
    ? created.data.workout_sets
    : [];
  const parsed = sets.flatMap((set) => {
    if (typeof set !== "object" || set == null) {
      return [];
    }
    if (
      !("id" in set) ||
      typeof set.id !== "string" ||
      !("set_type" in set) ||
      (set.set_type !== "work" && set.set_type !== "warmup") ||
      !("set_number" in set) ||
      typeof set.set_number !== "number"
    ) {
      return [];
    }
    return [
      {
        id: set.id,
        set_type: set.set_type as "work" | "warmup",
        set_number: set.set_number,
      },
    ];
  });
  const work = parsed
    .filter((set) => set.set_type === "work")
    .sort((left, right) => left.set_number - right.set_number);
  const keepIds = new Set(
    work.slice(-Math.max(0, keepWork)).map((set) => set.id),
  );
  const dropIds = parsed
    .filter((set) => set.set_type === "warmup" || !keepIds.has(set.id))
    .map((set) => set.id);
  if (dropIds.length > 0) {
    const removed = await supabase
      .from("workout_sets")
      .delete()
      .eq("user_id", userId)
      .in("id", dropIds);
    if (removed.error) {
      throw removed.error;
    }
  }
  const kept = work.filter((set) => keepIds.has(set.id));
  for (let index = 0; index < kept.length; index += 1) {
    const setNumber = index + 1;
    if (kept[index].set_number === setNumber) {
      continue;
    }
    const updated = await supabase
      .from("workout_sets")
      .update({ set_number: setNumber })
      .eq("user_id", userId)
      .eq("id", kept[index].id);
    if (updated.error) {
      throw updated.error;
    }
  }
}

async function readySwap(
  userId: string,
  sessionId: string,
  sessionExerciseId: string,
) {
  const session = await getSession(userId, sessionId);
  if (!session) {
    return null;
  }
  const detail = await loadSessionDetail(userId, session);
  const target = detail.exercises.find((item) => item.id === sessionExerciseId);
  if (!target) {
    throw new Error("Упражнение не найдено в тренировке.");
  }
  return { session, detail, target };
}

async function rankedSwaps(
  userId: string,
  session: { id: string; workout_type: ExerciseWithMax["workout_type"] },
  detail: SessionDetail,
  exerciseId: string,
) {
  const meta = await loadExerciseMuscleMeta(userId, [exerciseId]);
  const muscleId = primaryMuscle(
    resolveExerciseMuscleWeights(
      meta.get(exerciseId) ?? {
        exercise_id: exerciseId,
        name: "",
        source_exercise_id: null,
        body_part: null,
        name_en: null,
        name_ru: null,
        equipment: null,
        target: null,
        secondary_muscles: [],
      },
    ),
  );
  if (!muscleId) {
    return {
      muscle: null,
      muscleId: null,
      options: [] as ExerciseWithMax[],
      starters: [] as StarterExercise[],
    };
  }
  const [muscleExercises, allUserExercises] = await Promise.all([
    listExercisesForMuscle(userId, muscleId),
    listExercises(userId, "all"),
  ]);
  const current = detail.exercises.find(
    (item) => item.exercise_id === exerciseId,
  );
  const userRanked = rankSwapOptions({
    currentId: exerciseId,
    currentType: current?.exercise.workout_type ?? session.workout_type,
    takenIds: detail.exercises.map((item) => item.exercise_id),
    options: muscleExercises.map((exercise) => ({
      ...exercise,
      workoutType: exercise.workout_type,
    })),
    limit: 8,
  });

  const takenNameKeys = new Set<string>(
    allUserExercises.map((item) => exerciseNameKey(item.name)),
  );
  for (const row of detail.exercises) {
    takenNameKeys.add(exerciseNameKey(row.exercise.name));
  }
  const starters = starterCandidatesForMuscle({
    muscleId,
    takenNameKeys,
    limit: Math.max(4, 10 - userRanked.length),
  });

  return {
    muscle: MUSCLE_LABELS[muscleId],
    muscleId,
    options: userRanked,
    starters,
  };
}

async function previewSwaps(
  userId: string,
  session: NonNullable<Awaited<ReturnType<typeof getSession>>>,
  options: ExerciseWithMax[],
): Promise<SessionSwapOption[]> {
  if (!session || options.length === 0) {
    return [];
  }
  const template = session.template_id
    ? await getTemplate(userId, session.template_id)
    : null;
  const ctx = await loadPlanContext(userId, session, template);
  const ids = options.map((exercise) => exercise.id);
  const [tracks, feel] = await Promise.all([
    listTracksByExercise(userId, ids),
    loadLastWorkWeights(userId, ids, session.id),
  ]);
  for (const [id, track] of tracks) {
    ctx.trackByExercise.set(id, track);
  }
  for (const [id, weight] of feel) {
    if (weight > 0) {
      ctx.feelWeightByExercise.set(id, weight);
    }
  }

  return options.map((exercise) => ({
    exerciseId: exercise.id,
    name: exercise.short_name || exercise.name,
    line: swapPlanLine(previewSets(session.workout_type, exercise, ctx) ?? []),
    equipment: inferSwapEquipment(exercise.name, exercise.formula_preset),
    fromCatalog: false,
  }));
}

function previewSets(
  dayKind: WorkoutKind,
  exercise: ExerciseWithMax,
  ctx: PlanContext,
): PlannedSetRow[] | null {
  const track = ctx.trackByExercise.get(exercise.id) ?? null;
  const kind = resolveAdHocKind(exercise.workout_type, dayKind);
  const planned = plannedSetsForSlot(null, {
    kind,
    exercise,
    formulas: ctx.formulas,
    phaseKey: ctx.phaseKey,
    maxWeight: ctx.maxByExercise.get(exercise.id) ?? null,
    trackWeight: track ? trackCurrentWeight(track) : null,
    feelWeight: ctx.feelWeightByExercise.get(exercise.id) ?? null,
  });
  if (planned) {
    return planned;
  }
  return plannedSetsForSlot(adHocFeelPlan(kind), {
    kind,
    exercise,
    formulas: ctx.formulas,
    phaseKey: ctx.phaseKey,
    maxWeight: ctx.maxByExercise.get(exercise.id) ?? null,
    trackWeight: track ? trackCurrentWeight(track) : null,
    feelWeight: ctx.feelWeightByExercise.get(exercise.id) ?? null,
  });
}

async function attachOne(
  ctx: PlanContext,
  userId: string,
  sessionId: string,
  exerciseId: string,
) {
  const [tracks, feel] = await Promise.all([
    listTracksByExercise(userId, [exerciseId]),
    loadLastWorkWeights(userId, [exerciseId], sessionId),
  ]);
  const track = tracks.get(exerciseId);
  if (track) {
    ctx.trackByExercise.set(exerciseId, track);
  }
  const weight = feel.get(exerciseId);
  if (weight != null && weight > 0) {
    ctx.feelWeightByExercise.set(exerciseId, weight);
  }
}
