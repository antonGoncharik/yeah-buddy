import { getUserCalendarToday } from "@/entities/day/@x/workout/index.server";

import { UNIQUE_VIOLATION } from "@/entities/food/@x/workout";
import { createSupabaseServerClient } from "@/shared/lib/supabase/index.server";

import { exerciseNameKey } from "./dedupe-exercises";
import { CatalogExerciseNotFoundError } from "./exercise-catalog-errors";
import { getCatalogExercise } from "./exercise-catalog-store";
import type {
  ExerciseCreateInput,
  ExerciseUpdateInput,
} from "./exercise-schema";
import { listTracksByExercise, saveExerciseTrack } from "./exercise-tracks";
import {
  attachMaxes,
  copyMaxToCurrentPhase,
  correctWorkingMax,
  insertGlobalMax,
  listGlobalMaxes,
  resolveAchievedAt,
} from "./global-maxes";
import { defaultUnitForWorkoutType } from "./labels";
import { mapExercise } from "./map-rows";
import { loadExerciseMuscleMeta } from "./muscle-load";
import { resolveExerciseMuscleWeights } from "./muscle-resolve";
import { catalogUuidForStarterName } from "./starter-catalog-link";
import type { Exercise, ExerciseWithMax } from "./types/core";
import type { MuscleId } from "./types/muscles";

export async function listExercises(
  userId: string,
  filter: "active" | "archived" | "all" = "active",
): Promise<ExerciseWithMax[]> {
  const supabase = createSupabaseServerClient();
  let query = supabase
    .from("exercises")
    .select("*")
    .eq("user_id", userId)
    .order("name", { ascending: true });

  if (filter === "active") {
    query = query.eq("is_active", true);
  } else if (filter === "archived") {
    query = query.eq("is_active", false);
  }

  const result = await query;
  if (result.error) {
    throw result.error;
  }

  const exercises = (result.data ?? []).map((row) =>
    mapExercise(row as Record<string, unknown>),
  );
  const ids = exercises.map((exercise) => exercise.id);
  const [maxes, tracks] = await Promise.all([
    listGlobalMaxes(userId, ids),
    listTracksByExercise(userId, ids),
  ]);

  return exercises.map((exercise) => attachMaxes(exercise, maxes, tracks));
}

const MUSCLE_FILTER_MIN_WEIGHT = 0.25;

export async function listExercisesForMuscle(
  userId: string,
  muscleId: MuscleId,
  filter: "active" | "archived" | "all" = "active",
): Promise<ExerciseWithMax[]> {
  const exercises = await listExercises(userId, filter);
  if (exercises.length === 0) {
    return [];
  }
  const metaById = await loadExerciseMuscleMeta(
    userId,
    exercises.map((exercise) => exercise.id),
  );
  return exercises.filter((exercise) => {
    const meta = metaById.get(exercise.id);
    if (!meta) {
      return false;
    }
    const weights = resolveExerciseMuscleWeights(meta);
    return (weights[muscleId] ?? 0) >= MUSCLE_FILTER_MIN_WEIGHT;
  });
}

export async function getExercise(
  userId: string,
  id: string,
): Promise<ExerciseWithMax | null> {
  const supabase = createSupabaseServerClient();
  const result = await supabase
    .from("exercises")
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

  const exercise = mapExercise(result.data as Record<string, unknown>);
  const [maxes, tracks] = await Promise.all([
    listGlobalMaxes(userId, [exercise.id]),
    listTracksByExercise(userId, [exercise.id]),
  ]);
  return attachMaxes(exercise, maxes, tracks);
}

export async function ensureNamedExercise(
  userId: string,
  input: {
    name: string;
    short_name: string | null;
    category: Exercise["category"];
    workout_type: Exercise["workout_type"];
    unit: Exercise["unit"];
    weight_step: number;
    formula_preset: Exercise["formula_preset"];
  },
): Promise<Exercise> {
  const catalog = await listExercises(userId, "all");
  const needle = exerciseNameKey(input.name);
  const found = catalog.find(
    (exercise) => exerciseNameKey(exercise.name) === needle,
  );
  if (found) {
    if (!found.is_active) {
      await archiveExercise(userId, found.id, false);
    }
    return found;
  }

  const supabase = createSupabaseServerClient();
  const catalogExerciseId = await catalogUuidForStarterName(
    supabase,
    input.name,
  );
  const inserted = await supabase
    .from("exercises")
    .insert({
      user_id: userId,
      name: input.name,
      short_name: input.short_name,
      category: input.category,
      workout_type: input.workout_type,
      unit: input.unit,
      weight_step: input.weight_step,
      formula_preset: input.formula_preset,
      ...(catalogExerciseId ? { catalog_exercise_id: catalogExerciseId } : {}),
    })
    .select("*")
    .single();

  if (inserted.error?.code === UNIQUE_VIOLATION) {
    const raced = await listExercises(userId, "all");
    const existing = raced.find(
      (exercise) => exerciseNameKey(exercise.name) === needle,
    );
    if (existing) {
      if (!existing.is_active) {
        await archiveExercise(userId, existing.id, false);
      }
      return existing;
    }
  }

  if (inserted.error || !inserted.data) {
    throw inserted.error ?? new Error("Exercise insert failed");
  }

  return mapExercise(inserted.data as Record<string, unknown>);
}

export async function createExercise(
  userId: string,
  input: ExerciseCreateInput,
): Promise<ExerciseWithMax> {
  const supabase = createSupabaseServerClient();
  const catalogExerciseId = await catalogUuidForStarterName(
    supabase,
    input.name,
  );
  const inserted = await supabase
    .from("exercises")
    .insert({
      user_id: userId,
      name: input.name,
      short_name: input.short_name,
      category: input.category,
      workout_type: input.workout_type,
      unit: input.unit,
      weight_step: input.weight_step,
      formula_preset: input.formula_preset,
      slot: input.slot,
      ...(catalogExerciseId ? { catalog_exercise_id: catalogExerciseId } : {}),
    })
    .select("*")
    .single();

  if (inserted.error || !inserted.data) {
    throw inserted.error ?? new Error("Exercise insert failed");
  }

  const exercise = mapExercise(inserted.data as Record<string, unknown>);
  if (input.max_weight != null && input.max_weight > 0) {
    await insertGlobalMax(userId, {
      exerciseId: exercise.id,
      maxWeight: input.max_weight,
      achievedAt: resolveAchievedAt(
        input.achieved_at,
        await getUserCalendarToday(userId),
      ),
    });
    await copyMaxToCurrentPhase(
      supabase,
      userId,
      exercise.id,
      input.max_weight,
    );
  }
  if (input.start_weight != null && input.start_weight > 0) {
    await saveExerciseTrack(userId, exercise.id, {
      weight: input.start_weight,
    });
  }

  const created = await getExercise(userId, exercise.id);
  if (!created) {
    throw new Error("Exercise lookup failed");
  }

  return created;
}

export async function updateExercise(
  userId: string,
  id: string,
  input: ExerciseUpdateInput,
): Promise<ExerciseWithMax | null> {
  if (input.catalog_exercise_id !== undefined) {
    if (input.catalog_exercise_id != null) {
      const catalog = await getCatalogExercise(input.catalog_exercise_id);
      if (!catalog) {
        throw new CatalogExerciseNotFoundError();
      }
    }
  }

  const supabase = createSupabaseServerClient();
  const updated = await supabase
    .from("exercises")
    .update({
      name: input.name,
      short_name: input.short_name ?? null,
      category: input.category,
      workout_type: input.workout_type,
      unit: input.unit ?? defaultUnitForWorkoutType(input.workout_type),
      ...(input.weight_step != null ? { weight_step: input.weight_step } : {}),
      ...(input.formula_preset != null
        ? { formula_preset: input.formula_preset }
        : {}),
      ...(input.slot !== undefined ? { slot: input.slot } : {}),
      ...(input.catalog_exercise_id !== undefined
        ? { catalog_exercise_id: input.catalog_exercise_id }
        : {}),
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

  if (input.max_weight != null) {
    await correctWorkingMax({
      userId,
      exerciseId: id,
      maxWeight: input.max_weight,
    });
  }

  return getExercise(userId, id);
}

export async function archiveExercise(
  userId: string,
  id: string,
  archived: boolean,
): Promise<ExerciseWithMax | null> {
  const supabase = createSupabaseServerClient();
  const updated = await supabase
    .from("exercises")
    .update({
      is_active: !archived,
      archived_at: archived ? new Date().toISOString() : null,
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

  return getExercise(userId, id);
}
