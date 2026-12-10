import { formatWeight } from "@/entities/workout";

export const WEIGHT_RULER_STEP_KG = 2.5;

const HEADROOM_KG = 40;
const MIN_SPAN_KG = 200;
const MAX_SPAN_KG = 500;

/** How far the ruler extends, with room past the current bar. */
export function weightRulerSpanKg(currentKg: number): number {
  const safe = Number.isFinite(currentKg) && currentKg > 0 ? currentKg : 0;
  const padded =
    Math.ceil((safe + HEADROOM_KG) / WEIGHT_RULER_STEP_KG) *
    WEIGHT_RULER_STEP_KG;
  return Math.min(MAX_SPAN_KG, Math.max(MIN_SPAN_KG, padded));
}

export function weightRulerSteps(maxKg: number): number {
  if (!(maxKg > 0)) {
    return 0;
  }
  return Math.round(maxKg / WEIGHT_RULER_STEP_KG);
}

export function weightRulerIndex(kg: number, maxKg: number): number {
  const steps = weightRulerSteps(maxKg);
  if (steps <= 0) {
    return 0;
  }
  const raw = Number.isFinite(kg) ? kg : 0;
  const index = Math.round(raw / WEIGHT_RULER_STEP_KG);
  return Math.min(Math.max(index, 0), steps);
}

export function weightFromRulerIndex(index: number): number {
  const safe = Number.isFinite(index) ? Math.max(0, Math.round(index)) : 0;
  return Math.round(safe * WEIGHT_RULER_STEP_KG * 10) / 10;
}

/**
 * A layout scroll must not replace the kilograms the lifter typed.
 * Only a real drag on the ruler writes a new draft.
 */
export function weightDraftFromRuler(
  typed: string,
  kilograms: number,
  gesture: boolean,
): string {
  if (!gesture || !Number.isFinite(kilograms)) {
    return typed;
  }
  return formatWeight(Math.max(0, kilograms));
}

export function readWeightRulerKg(
  scrollLeft: number,
  itemWidth: number,
  maxKg: number,
): number {
  const steps = weightRulerSteps(maxKg);
  if (itemWidth <= 0 || steps <= 0) {
    return 0;
  }
  const index = Math.round(scrollLeft / itemWidth);
  return weightFromRulerIndex(Math.min(Math.max(index, 0), steps));
}
