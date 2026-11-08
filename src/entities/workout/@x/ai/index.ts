export {
  formatFrequencyVsProgram,
  formatSessionRateHalves,
  formatWeekRate,
  GYM_GAP_DAYS,
  gymGapDays,
  pluralWorkouts,
  sessionRateHalves,
  summarizeWorkoutHistory,
  windowGymSessions,
  workoutsPerWeek,
} from "../../model/history-stats";
export {
  phaseLabel,
  SESSION_FEEL_LABELS,
  WORKOUT_KIND_LABELS,
} from "../../model/labels";

export { formatTonnage, formatWeight } from "../../model/numbers";

export type { PeakRecord, WeekTonnage } from "../../model/progress-control";
export {
  formatPeakRecord,
  formatWeeklyTonnageLine,
  peakRecords,
  totalTonnage,
  weeklyTonnage,
} from "../../model/progress-control";
export {
  CATEGORY_SHORT_LABELS,
  categoryAverages,
} from "../../model/progress-stats";
export { windowStrengthProgress } from "../../model/progress-window";

export type { CurrentMacroState } from "../../model/types/macro";
export type { MuscleSnapshot } from "../../model/types/muscles";
export type {
  ExerciseProgress,
  StrengthProgress,
} from "../../model/types/progress";
export type { RecentWorkoutSession } from "../../model/types/session";
