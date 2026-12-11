import { estimateE1rm, rirForEstimate } from "./e1rm";
import { floorToStep } from "./formulas";
import { exerciseShortLabel } from "./labels";
import { formatWeight } from "./numbers";
import type { SessionFeel } from "./types/core";
import type { SessionDetail, SessionMaxRaiseOffer } from "./types/session";

export function proposeMaxFromWorkSets(input: {
  sessionMax: number;
  step: number;
  sets: Array<{
    set_type: string;
    planned_weight: number | null;
    actual_weight: number | null;
    planned_reps: number | null;
    actual_reps: number | null;
    planned_rir?: number | null;
    actual_rir?: number | null;
  }>;
}): number | null {
  let best: number | null = null;
  for (const set of input.sets) {
    if (set.set_type !== "work") {
      continue;
    }
    const plannedWeight = set.planned_weight ?? set.actual_weight;
    if (plannedWeight == null || plannedWeight <= 0) {
      continue;
    }
    const actualWeight = set.actual_weight ?? plannedWeight;
    const actualReps = set.actual_reps ?? set.planned_reps;
    if (actualReps == null || actualReps <= 0) {
      continue;
    }
    const plannedE1 = estimateE1rm(
      plannedWeight,
      set.planned_reps,
      set.planned_rir ?? null,
    );
    const actualE1 = estimateE1rm(
      actualWeight,
      actualReps,
      rirForEstimate(set),
    );
    if (plannedE1 == null || actualE1 == null || actualE1 <= plannedE1) {
      continue;
    }

    const next = floorToStep(
      (input.sessionMax * actualE1) / plannedE1,
      input.step,
    );
    if (!(next > input.sessionMax) || (best != null && next <= best)) {
      continue;
    }
    best = next;
  }

  return best;
}

export function proposeSessionMaxRaises(input: {
  inCycle: boolean;
  feel: SessionFeel | null;
  currentMaxByExercise: Map<string, number>;
  exercises: Array<{
    exercise_id: string;
    name: string;
    max_weight: number;
    weight_step: number;
    sets: Array<{
      set_type: string;
      planned_weight: number | null;
      actual_weight: number | null;
      planned_reps: number | null;
      actual_reps: number | null;
      planned_rir?: number | null;
      actual_rir?: number | null;
    }>;
  }>;
}): SessionMaxRaiseOffer[] {
  if (input.inCycle || input.feel === "miss") {
    return [];
  }

  const offers: SessionMaxRaiseOffer[] = [];
  for (const item of input.exercises) {
    const proposed = proposeMaxFromWorkSets({
      sessionMax: item.max_weight,
      step: item.weight_step,
      sets: item.sets,
    });
    if (proposed == null || proposed <= 0) {
      continue;
    }

    const from =
      input.currentMaxByExercise.get(item.exercise_id) ?? item.max_weight;
    if (proposed <= from) {
      continue;
    }

    offers.push({
      exercise_id: item.exercise_id,
      name: item.name,
      from_weight: from,
      to_weight: proposed,
    });
  }

  return offers;
}

export function sessionRaiseOffers(
  detail: Pick<SessionDetail, "session" | "phase" | "exercises">,
  currentMaxByExercise: Map<string, number>,
): SessionMaxRaiseOffer[] {
  if (detail.session.status !== "completed") {
    return [];
  }

  return proposeSessionMaxRaises({
    inCycle: Boolean(detail.session.phase_id || detail.phase),
    feel: detail.session.feel,
    currentMaxByExercise,
    exercises: detail.exercises.flatMap((item) =>
      item.max_weight != null
        ? [
            {
              exercise_id: item.exercise_id,
              name: exerciseShortLabel(
                item.exercise.short_name,
                item.exercise.name,
              ),
              max_weight: item.max_weight,
              weight_step: item.exercise.weight_step,
              sets: item.sets,
            },
          ]
        : [],
    ),
  });
}

export function raiseMaxConfirmMessage(offers: SessionMaxRaiseOffer[]): string {
  const parts = offers.map(
    (item) =>
      `${item.name} ${formatWeight(item.from_weight)} → ${formatWeight(item.to_weight)}`,
  );
  if (parts.length === 1) {
    return `Поднять максимум: ${parts[0]} кг?`;
  }
  return `Поднять максимум: ${parts.join(", ")}?`;
}
