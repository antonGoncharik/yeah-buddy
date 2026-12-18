export type { EarlyHabitSnapshot } from "./model/habit";
export {
  buildEarlyHabitSnapshot,
  earlyHabitFoodMilestone,
  earlyHabitLead,
  FOOD_STREAK_SUMMARY_DAYS,
  foodStreakLabel,
  inEarlyHabitWindow,
  priorFoodLogDays,
} from "./model/habit";
export type { HabitBridgeSnapshot } from "./model/habit-bridge";
export {
  buildHabitBridgeSnapshot,
  habitBridgeLead,
  inHabitBridgeWindow,
} from "./model/habit-bridge";
export type { PauseDays } from "./model/pause";
export {
  PAUSE_LIGHTEN_PERCENT,
  pauseCovers,
  pauseReturnDue,
} from "./model/pause";

export type { EmptyStartCopy } from "./model/retention-entry";
export {
  emptyStartCopy,
  inRetentionTail,
  onboardingAgeDays,
} from "./model/retention-entry";
