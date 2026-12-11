export {
  averageMacros,
  KCAL_HIT_RATIO,
  type MacroAverages,
  type NutritionHits,
  nutritionHits,
  splitAverages,
} from "./averages";
export {
  CARBS_HIT_RATIO,
  FAT_HIT_RATIO,
  GOAL_BAND_LABELS,
  type GoalMetric,
  type GoalStatus,
  goalStatus,
  kcalInGoal,
  kcalOverGoal,
  kcalRoom,
  type MacroMetric,
  macroGoalToleranceGrams,
  macroInGoal,
  macroOverGoal,
  macroReached,
  macroRoomGrams,
  macroShortfallGrams,
  metricInGoal,
  PROTEIN_UNDER_RATIO,
  proteinInGoal,
} from "./macro-hit";
export {
  type HistoryMetric,
  metricFact,
  metricTarget,
  type NutritionMetric,
  pluralDays,
} from "./metric-copy";
export {
  type ProteinPerKgStats,
  proteinPerKgStats,
} from "./protein-per-kg";
export {
  chronological,
  hasOlderThanRange,
  isNutritionRange,
  type NutritionRange,
  windowDays,
} from "./range";
