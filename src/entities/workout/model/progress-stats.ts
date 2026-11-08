import {
  bodyWeightOnOrBefore,
  relativeStrength,
} from "@/entities/day/@x/workout";
import type { ExerciseCategory, WorkoutKind } from "./types/core";
import type { ExerciseProgress, ProgressPoint } from "./types/progress";

export type ProgressMetric =
  | "weight"
  | "e1rm"
  | "seconds"
  | "relative"
  | "tonnage";

export const CATEGORY_SHORT_LABELS: Record<ExerciseCategory, string> = {
  base: "База",
  isolation: "Изоляция",
};

const CATEGORY_ORDER: ExerciseCategory[] = ["base", "isolation"];

export function categoryAverages(
  exercises: ExerciseProgress[],
): Array<{ id: ExerciseCategory; avg_percent: number }> {
  return CATEGORY_ORDER.flatMap((id) => {
    const percents = exercises.flatMap((item) =>
      item.category === id && item.percent != null ? [item.percent] : [],
    );
    if (percents.length === 0) {
      return [];
    }

    return [
      {
        id,
        avg_percent:
          percents.reduce((sum, value) => sum + value, 0) / percents.length,
      },
    ];
  });
}

export function secondsSeries(points: ProgressPoint[]): ProgressPoint[] {
  return points.filter((point) => point.seconds != null && point.seconds > 0);
}

export function hasSecondsSeries(points: ProgressPoint[]): boolean {
  return secondsSeries(points).length >= 2;
}

export function tonnageSeries(points: ProgressPoint[]): ProgressPoint[] {
  return points.filter((point) => point.tonnage != null && point.tonnage > 0);
}

export function hasTonnageSeries(points: ProgressPoint[]): boolean {
  return tonnageSeries(points).length >= 2;
}

export function e1rmSeries(points: ProgressPoint[]): ProgressPoint[] {
  return points.filter((point) => point.e1rm != null && point.e1rm > 0);
}

export function hasE1rmSeries(points: ProgressPoint[]): boolean {
  return e1rmSeries(points).length >= 2;
}

export function relativeSeries(points: ProgressPoint[]): ProgressPoint[] {
  return points.filter((point) => point.relative != null && point.relative > 0);
}

export function hasRelativeSeries(points: ProgressPoint[]): boolean {
  return relativeSeries(points).length >= 2;
}

export function metricPoints(
  points: ProgressPoint[],
  metric: ProgressMetric,
): ProgressPoint[] {
  if (metric === "seconds") {
    return secondsSeries(points);
  }
  if (metric === "relative") {
    return relativeSeries(points);
  }
  if (metric === "tonnage") {
    return tonnageSeries(points);
  }
  if (metric === "e1rm") {
    return e1rmSeries(points);
  }
  return points;
}

export function metricValues(
  points: ProgressPoint[],
  metric: ProgressMetric,
): number[] {
  if (metric === "seconds") {
    return secondsSeries(points).map((point) => point.seconds ?? 0);
  }
  if (metric === "relative") {
    return relativeSeries(points).map((point) => point.relative ?? 0);
  }
  if (metric === "tonnage") {
    return tonnageSeries(points).map((point) => point.tonnage ?? 0);
  }
  if (metric === "e1rm") {
    return e1rmSeries(points).map((point) => point.e1rm ?? 0);
  }

  return points.map((point) => point.weight);
}

export function progressKinds(points: ProgressPoint[]): WorkoutKind[] {
  const seen: WorkoutKind[] = [];
  for (const point of points) {
    if (
      (point.kind === "dynamic" || point.kind === "static") &&
      !seen.includes(point.kind)
    ) {
      seen.push(point.kind);
    }
  }
  return seen;
}

export function lastProgressKind(points: ProgressPoint[]): WorkoutKind | null {
  for (let index = points.length - 1; index >= 0; index -= 1) {
    const kind = points[index]?.kind;
    if (kind === "dynamic" || kind === "static") {
      return kind;
    }
  }
  return null;
}

export function pointsForKind(
  points: ProgressPoint[],
  kind: WorkoutKind | null,
): ProgressPoint[] {
  if (kind == null) {
    return points;
  }
  const filtered = points.filter((point) => point.kind === kind);
  return filtered.length > 0 ? filtered : points;
}

/** Last session's kind, so a heavy static hold is not compared to a later dynamic set. */
export function primaryProgressPoints(
  points: ProgressPoint[],
): ProgressPoint[] {
  const kinds = progressKinds(points);
  if (kinds.length <= 1) {
    return points;
  }
  return pointsForKind(points, lastProgressKind(points));
}

export function withRelativePoints(
  points: ProgressPoint[],
  weights: Array<{ date: string; weight: number }>,
): ProgressPoint[] {
  return points.map((point) => {
    const body = bodyWeightOnOrBefore(weights, point.date);
    return {
      ...point,
      body_weight: body,
      relative: body == null ? null : relativeStrength(point.weight, body),
    };
  });
}
