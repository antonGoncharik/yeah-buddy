export {
  averageMacros,
  KCAL_HIT_RATIO,
  type MacroAverages,
  type NutritionHits,
  nutritionHits,
  splitAverages,
} from "./averages";
export {
  MACRO_HIT_RATIO,
  macroGoalToleranceGrams,
  macroInGoal,
  macroOverGoal,
  macroReached,
  macroRoomGrams,
  macroShortfallGrams,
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
