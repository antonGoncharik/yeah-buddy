import { formatWeight } from "./numbers";
import { platesLine, platesPerSide } from "./plates";

export interface UpcomingExercise {
  name: string;
  sets: readonly {
    id: string;
    set_type: string;
    is_completed: boolean;
    planned_weight: number | null;
  }[];
}

type UpcomingHit = {
  name: string;
  planned_weight: number;
};

function upcomingWorkHit(
  exercises: readonly UpcomingExercise[],
  openSetIds: readonly string[],
): UpcomingHit | null {
  const rows = exercises.flatMap((exercise) =>
    exercise.sets.map((set) => ({ ...set, name: exercise.name })),
  );
  const open = rows.find(
    (set) =>
      openSetIds.includes(set.id) &&
      set.set_type === "work" &&
      !set.is_completed &&
      set.planned_weight != null &&
      set.planned_weight > 0,
  );
  const fallback = rows.find(
    (set) =>
      set.set_type === "work" &&
      !set.is_completed &&
      set.planned_weight != null &&
      set.planned_weight > 0,
  );
  const hit = open ?? fallback;
  if (hit?.planned_weight == null || !(hit.planned_weight > 0)) {
    return null;
  }
  return { name: hit.name, planned_weight: hit.planned_weight };
}

/** The next open work set, with plates when it is a barbell. */
export function upcomingWorkLine(
  exercises: readonly UpcomingExercise[],
  openSetIds: readonly string[],
): string | null {
  const hit = upcomingWorkHit(exercises, openSetIds);
  if (!hit) {
    return null;
  }
  const head = `Следующий: ${hit.name} ${formatWeight(hit.planned_weight)} кг`;
  const plates = platesLine(hit.planned_weight);
  return plates ? `${head} · ${plates}` : head;
}

/** Plates on one side of the next open work set. Null when it is not a bar load. */
export function upcomingWorkPlates(
  exercises: readonly UpcomingExercise[],
  openSetIds: readonly string[],
): number[] | null {
  const hit = upcomingWorkHit(exercises, openSetIds);
  if (!hit) {
    return null;
  }
  const plates = platesPerSide(hit.planned_weight);
  if (!plates || plates.length === 0) {
    return null;
  }
  return plates;
}
