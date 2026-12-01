import { calcPlannedWeight, floorToStep } from "./formulas";
import { formatWeight } from "./numbers";
import { platesLine, platesPerSide } from "./plates";
import type { FormulaPreset } from "./types/core";
import { EMPTY_BAR_KG } from "./warmup-from-work";

export interface QuickWarmupStep {
  index: number;
  weight: number;
  reps: number;
  label: string;
  platesText: string | null;
  sidePlates: number[] | null;
}

const BARBELL_NAME_HINT =
  /штан|гриф|присед|станов|румын|жим лёжа|жим лежа|жим стоя|армейск/i;

export function inferWarmupPreset(
  preset: FormulaPreset,
  exerciseName: string,
): Exclude<FormulaPreset, "none"> | null {
  if (preset === "barbell" || preset === "cable") {
    return preset;
  }
  if (BARBELL_NAME_HINT.test(exerciseName)) {
    return "barbell";
  }
  return null;
}

export function buildQuickWarmupRamp(input: {
  workingWeight: number | null;
  weightStep: number;
  preset: FormulaPreset;
  exerciseName: string;
}): QuickWarmupStep[] {
  const { workingWeight } = input;
  if (workingWeight == null || !Number.isFinite(workingWeight)) {
    return [];
  }
  const effectivePreset = inferWarmupPreset(input.preset, input.exerciseName);
  if (!effectivePreset) {
    return [];
  }

  const step = input.weightStep > 0 ? input.weightStep : 2.5;
  const isBarbell = effectivePreset === "barbell";
  const minWork = isBarbell ? 32.5 : 25;
  if (workingWeight < minWork) {
    return [];
  }

  const blueprint: Array<{ pct: number; reps: number; emptyBar?: boolean }> =
    isBarbell
      ? workingWeight >= 80
        ? [
            { pct: 0, reps: 8, emptyBar: true },
            { pct: 55, reps: 5 },
            { pct: 75, reps: 3 },
            { pct: 88, reps: 1 },
          ]
        : [
            { pct: 0, reps: 8, emptyBar: true },
            { pct: 60, reps: 5 },
            { pct: 80, reps: 3 },
          ]
      : [
          { pct: 50, reps: 8 },
          { pct: 75, reps: 4 },
        ];

  const out: QuickWarmupStep[] = [];
  let prevWeight: number | null = null;

  for (const item of blueprint) {
    let kg = item.emptyBar
      ? EMPTY_BAR_KG
      : calcPlannedWeight(workingWeight, item.pct, step);
    if (isBarbell) {
      kg = Math.max(EMPTY_BAR_KG, kg);
    }
    if (kg >= workingWeight) {
      kg = floorToStep(workingWeight - step, step);
    }
    if (kg <= 0 || kg >= workingWeight) {
      continue;
    }
    if (prevWeight != null && kg <= prevWeight) {
      continue;
    }

    const side = isBarbell ? platesPerSide(kg) : null;
    out.push({
      index: out.length + 1,
      weight: kg,
      reps: item.reps,
      label: `${formatWeight(kg)} × ${item.reps}`,
      platesText: isBarbell ? platesLine(kg) : null,
      sidePlates: side && side.length > 0 ? side : null,
    });
    prevWeight = kg;
  }

  return out;
}
