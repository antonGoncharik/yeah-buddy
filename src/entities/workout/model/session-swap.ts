import { exerciseNameKey } from "./dedupe-exercises";
import { resolveExerciseMuscleWeights } from "./muscle-resolve";
import { MUSCLE_IDS } from "./muscle-taxonomy";
import { formatSeconds, formatWeight } from "./numbers";
import type { PlannedSetRow } from "./slot-plan";
import { starterSourceExerciseId } from "./starter-catalog-map";
import { STARTER_EXERCISES, type StarterExercise } from "./starter-exercises";
import type { FormulaPreset } from "./types/core";
import type { MuscleId } from "./types/muscles";

export type SwapEquipmentKind =
  | "dumbbell"
  | "machine"
  | "barbell"
  | "bodyweight";

export const SWAP_EQUIPMENT_LABELS: Record<SwapEquipmentKind, string> = {
  dumbbell: "Гантели",
  machine: "Тренажёр / блок",
  barbell: "Штанга",
  bodyweight: "Свой вес",
};

export function inferSwapEquipment(
  name: string,
  preset: FormulaPreset = "none",
): SwapEquipmentKind {
  if (/гантел|молотк|концентрир/i.test(name)) {
    return "dumbbell";
  }
  if (/тренаж|блок|кроссовер|гак|сгибание ног|разгибание ног/i.test(name)) {
    return "machine";
  }
  if (
    /отжиман|подтягиван|брусь|планк|лодочк|без веса|ягодичный мост/i.test(name)
  ) {
    return "bodyweight";
  }
  if (
    preset === "barbell" ||
    /штан|присед|станов|румын|гудмонинг|скотт|французск/i.test(name)
  ) {
    return "barbell";
  }
  return preset === "cable" ? "machine" : "dumbbell";
}

export function starterCandidatesForMuscle(input: {
  muscleId: MuscleId;
  takenNameKeys: ReadonlySet<string>;
  limit?: number;
}): StarterExercise[] {
  const limit = input.limit ?? 8;
  const matched: StarterExercise[] = [];

  for (const starter of STARTER_EXERCISES) {
    if (input.takenNameKeys.has(exerciseNameKey(starter.name))) {
      continue;
    }
    const sourceId = starterSourceExerciseId(starter.name);
    const weights = resolveExerciseMuscleWeights({
      exercise_id: starter.name,
      name: starter.name,
      source_exercise_id: sourceId,
      body_part: null,
      name_en: null,
      name_ru: starter.name,
      equipment: null,
      target: null,
      secondary_muscles: [],
    });
    if ((weights[input.muscleId] ?? 0) >= 0.5) {
      matched.push(starter);
    }
  }

  // Prefer non-barbell stations first when swapping a busy rack!
  return matched
    .sort((left, right) => {
      const eqLeft = inferSwapEquipment(left.name, left.formula_preset);
      const eqRight = inferSwapEquipment(right.name, right.formula_preset);
      const rank = (eq: SwapEquipmentKind) =>
        eq === "dumbbell"
          ? 0
          : eq === "machine"
            ? 1
            : eq === "bodyweight"
              ? 2
              : 3;
      const diff = rank(eqLeft) - rank(eqRight);
      return diff !== 0 ? diff : left.name.localeCompare(right.name, "ru");
    })
    .slice(0, limit);
}

const PRIMARY_MIN = 0.25;

export function primaryMuscle(
  weights: Partial<Record<MuscleId, number>>,
): MuscleId | null {
  let best: MuscleId | null = null;
  let score = 0;
  for (const id of MUSCLE_IDS) {
    const value = weights[id] ?? 0;
    if (value > score) {
      score = value;
      best = id;
    }
  }
  return score >= PRIMARY_MIN ? best : null;
}

export function rankSwapOptions<
  T extends { id: string; name: string; workoutType: string },
>(input: {
  currentId: string;
  currentType: string;
  takenIds: readonly string[];
  options: readonly T[];
  limit?: number;
}): T[] {
  const taken = new Set(input.takenIds);
  const limit = input.limit ?? 5;
  return input.options
    .filter((item) => item.id !== input.currentId && !taken.has(item.id))
    .sort((left, right) => {
      const leftType = left.workoutType === input.currentType ? 0 : 1;
      const rightType = right.workoutType === input.currentType ? 0 : 1;
      if (leftType !== rightType) {
        return leftType - rightType;
      }
      return left.name.localeCompare(right.name, "ru");
    })
    .slice(0, limit);
}

/** One line for the swap sheet: working sets and the weight the plan would use. */
export function swapPlanLine(sets: readonly PlannedSetRow[]): string | null {
  const work = sets.filter((set) => set.set_type === "work");
  const first = work[0];
  if (!first) {
    return null;
  }
  if (first.planned_seconds != null && first.planned_reps == null) {
    return `${work.length}×${formatSeconds(first.planned_seconds)} с`;
  }
  const reps =
    first.planned_reps != null && first.planned_reps_to != null
      ? `${first.planned_reps}–${first.planned_reps_to}`
      : first.planned_reps != null
        ? String(first.planned_reps)
        : null;
  const count = reps ? `${work.length}×${reps}` : `${work.length} подхода`;
  if (first.planned_weight != null && first.planned_weight > 0) {
    return `${count} · ${formatWeight(first.planned_weight)} кг`;
  }
  return `${count} · по самочувствию`;
}

/** Replace the whole line, keep finished sets and swap the rest, or refuse. */
export function swapMode(
  sets: readonly { is_completed: boolean; set_type: string }[],
): "replace" | "continue" | "blocked" {
  if (!sets.some((set) => set.is_completed)) {
    return "replace";
  }
  const openWork = sets.some(
    (set) => !set.is_completed && set.set_type === "work",
  );
  return openWork ? "continue" : "blocked";
}
