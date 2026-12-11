export type MacroMetric = "protein" | "fat" | "carbs";
export type GoalMetric = MacroMetric | "kcal";
export type GoalStatus = "under" | "ok" | "over" | "none";

/**
 * Single source of truth for daily nutrition goal tolerance bands.
 *
 * - Protein: lower floor −5% (≥95% of target), no upper penalty — in modern
 *   sports nutrition protein is a daily minimum; eating above target is fine
 *   while total energy stays governed by calories.
 * - Calories: ±7% symmetric band (~±140–175 kcal on 2000–2500 kcal) — absorbs
 *   label/weighing variance without erasing a 300–500 kcal deficit or lean surplus.
 * - Fats & Carbs: ±15% symmetric band — realistic day-to-day flexibility once
 *   calories and protein are on target.
 */
export const PROTEIN_UNDER_RATIO = 0.05;
export const FAT_HIT_RATIO = 0.15;
export const CARBS_HIT_RATIO = 0.15;
export const KCAL_HIT_RATIO = 0.07;

export const GOAL_BAND_LABELS: Record<GoalMetric, string> = {
  protein: "≥95%",
  fat: "±15%",
  carbs: "±15%",
  kcal: "±7%",
};

export function metricToleranceRatio(metric: GoalMetric): number {
  switch (metric) {
    case "protein":
      return PROTEIN_UNDER_RATIO;
    case "fat":
      return FAT_HIT_RATIO;
    case "carbs":
      return CARBS_HIT_RATIO;
    case "kcal":
      return KCAL_HIT_RATIO;
  }
}

export function macroGoalToleranceGrams(
  target: number,
  metric: MacroMetric = "protein",
): number {
  return target > 0 ? target * metricToleranceRatio(metric) : 0;
}

export function goalStatus(
  fact: number,
  target: number,
  metric: GoalMetric,
): GoalStatus {
  if (target <= 0) {
    return "none";
  }
  const tolerance = target * metricToleranceRatio(metric);
  if (fact <= 0 || fact < target - tolerance) {
    return "under";
  }
  if (metric === "protein") {
    return "ok";
  }
  if (fact > target + tolerance) {
    return "over";
  }
  return "ok";
}

export function metricInGoal(
  fact: number,
  target: number,
  metric: GoalMetric,
): boolean {
  return goalStatus(fact, target, metric) === "ok";
}

export function proteinInGoal(fact: number, target: number): boolean {
  return metricInGoal(fact, target, "protein");
}

export function kcalInGoal(fact: number, target: number): boolean {
  return metricInGoal(fact, target, "kcal");
}

export function kcalOverGoal(fact: number, target: number): boolean {
  return goalStatus(fact, target, "kcal") === "over";
}

export function kcalRoom(fact: number, target: number): number {
  if (target <= 0) {
    return -fact;
  }
  return target * (1 + KCAL_HIT_RATIO) - fact;
}

export function macroInGoal(
  fact: number,
  target: number,
  metric: MacroMetric,
): boolean {
  return metricInGoal(fact, target, metric);
}

/** At target or within the lower floor of the goal band. */
export function macroReached(
  fact: number,
  target: number,
  metric: MacroMetric = "protein",
): boolean {
  if (target <= 0 || fact <= 0) {
    return false;
  }
  return fact >= target - macroGoalToleranceGrams(target, metric);
}

/** Past the upper side of the goal band (never true for protein). */
export function macroOverGoal(
  fact: number,
  target: number,
  metric: MacroMetric,
): boolean {
  return goalStatus(fact, target, metric) === "over";
}

/** Grams short of target once the fact sits below the lower floor. */
export function macroShortfallGrams(
  fact: number,
  target: number,
  metric: MacroMetric = "protein",
): number {
  if (target <= 0 || macroReached(fact, target, metric)) {
    return 0;
  }
  return Math.max(0, target - fact);
}

/** Remaining budget up to the upper edge of the fat/carbs goal band. */
export function macroRoomGrams(
  fact: number,
  target: number,
  metric: "fat" | "carbs",
): number {
  if (target <= 0) {
    return -fact;
  }
  return target + macroGoalToleranceGrams(target, metric) - fact;
}
