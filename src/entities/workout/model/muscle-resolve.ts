import type { ExerciseMuscleMeta } from "./muscle-aggregate";
import {
  applyCompoundGluteTargetFix,
  foldExerciseName,
  isIsolationCatalogTarget,
  mapCatalogSecondary,
  mapCatalogTarget,
  secondaryMuscleWeight,
} from "./muscle-catalog-map";
import { nameMuscleOverride } from "./muscle-name-overrides";
import { starterMuscleOverride } from "./muscle-starter-overrides";
import { resolveExerciseMuscles } from "./muscle-taxonomy";
import type { MuscleId } from "./types/muscles";

type MuscleWeights = Partial<Record<MuscleId, number>>;

const PRIMARY_WEIGHT = 1;

export function resolveExerciseMuscleWeights(
  meta: ExerciseMuscleMeta,
): Partial<Record<MuscleId, number>> {
  const override = starterMuscleOverride(meta.source_exercise_id);
  if (override) {
    return override;
  }

  const fromCatalog = weightsFromCatalog(meta);
  if (fromCatalog && Object.keys(fromCatalog).length > 0) {
    return fromCatalog;
  }

  const named = nameMuscleOverride([meta.name_ru, meta.name, meta.name_en]);
  if (named) {
    return named;
  }

  return resolveExerciseMuscles({
    body_part: meta.body_part,
    name_en: meta.name_en,
    name_ru: meta.name_ru,
    equipment: meta.equipment,
  });
}

function weightsFromCatalog(meta: ExerciseMuscleMeta): MuscleWeights | null {
  const target = meta.target?.trim();
  if (!target) {
    return null;
  }

  const nameFolded = foldExerciseName(
    `${meta.name_ru ?? ""} ${meta.name_en ?? ""} ${meta.name}`,
  );
  const primaryId = mapCatalogTarget(target, nameFolded);
  if (!primaryId) {
    return null;
  }

  const isolation = isIsolationCatalogTarget(target);
  const weights: MuscleWeights = {
    [primaryId]: PRIMARY_WEIGHT,
  };

  for (const label of meta.secondary_muscles ?? []) {
    const muscleId = mapCatalogSecondary(label, nameFolded);
    if (!muscleId) {
      continue;
    }
    const add = secondaryMuscleWeight(muscleId, isolation);
    weights[muscleId] = Math.max(weights[muscleId] ?? 0, add);
  }

  return applyCompoundGluteTargetFix(nameFolded, target, weights);
}
