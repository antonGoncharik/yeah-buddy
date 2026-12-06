import { estimateE1rm } from "./e1rm";
import { parseDecimal } from "./numbers";
import { parseRir, type SetDraft } from "./session-set-drafts";
import type { WorkoutSet } from "./types/session";

/** The bar a new estimate has to clear: logged history, or the max the plan used. */
export function historicalLiftMax(
  priorEstimate: number | null | undefined,
  declaredMax: number | null | undefined,
): number | null {
  let best: number | null = null;
  for (const value of [priorEstimate, declaredMax]) {
    if (value == null || !(value > 0)) {
      continue;
    }
    if (best == null || value > best) {
      best = value;
    }
  }
  return best;
}

function tenth(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Rounded estimated one-rep max when this working set is above the lift's
 * known max. The first time there is no known max, so nothing is new.
 */
export function liveSetMaxBadge(input: {
  setType: string;
  weight: number | null;
  reps: number | null;
  rir: number | null;
  historicalMax: number | null;
}): number | null {
  if (input.setType !== "work") {
    return null;
  }
  if (input.historicalMax == null || !(input.historicalMax > 0)) {
    return null;
  }
  if (input.weight == null || !(input.weight > 0)) {
    return null;
  }
  if (input.reps == null || !(input.reps > 0)) {
    return null;
  }
  const estimate = estimateE1rm(input.weight, input.reps, input.rir);
  if (estimate == null) {
    return null;
  }
  const rounded = tenth(estimate);
  if (rounded <= tenth(input.historicalMax)) {
    return null;
  }
  return rounded;
}

/** Weight, reps, and reserve currently shown for a set, draft first. */
export function visibleWorkLoad(
  set: Pick<
    WorkoutSet,
    | "planned_weight"
    | "planned_reps"
    | "planned_rir"
    | "actual_weight"
    | "actual_reps"
    | "actual_rir"
  >,
  draft: SetDraft | undefined,
): { weight: number | null; reps: number | null; rir: number | null } {
  const weightText = draft?.weight;
  const repsText = draft?.reps;
  const weight =
    weightText != null && weightText.trim() !== ""
      ? parseDecimal(weightText)
      : (set.actual_weight ?? set.planned_weight);
  const reps =
    repsText != null && repsText.trim() !== ""
      ? parseDecimal(repsText)
      : (set.actual_reps ?? set.planned_reps);
  const typed = draft != null ? parseRir(draft.rir) : set.actual_rir;
  return {
    weight,
    reps,
    rir: typed ?? set.planned_rir ?? null,
  };
}
