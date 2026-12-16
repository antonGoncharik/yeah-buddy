export type { BodyWeightWindow } from "./model/body-weight";
export {
  bodyWeightWindow,
  formatBodyWeight,
  formatProteinPerKg,
  formatRelative,
  formatSignedBodyWeight,
  historyWeightPoints,
  parseBodyWeight,
  parseWaist,
  proteinPerKg,
} from "./model/body-weight";
export {
  applyRemainingFromCache,
  daysUrl,
  forgetOpenDayGoalCache,
  optimisticCreatedDay,
  peekFood,
  peekTemplate,
  previewMealItemGrams,
  readCachedDay,
  rememberDay,
  subscribeDayCache,
  targetsFromCache,
  withDayOptimistic,
  writeCachedEnergyGoal,
  writeCachedNamedMeals,
  writeDayResponse,
} from "./model/cache";
export { resolveClientIdAlias } from "./model/client-id-alias";
export {
  calendarDateInTimeZone,
  calendarToday,
  isCatchUpWindowDate,
  isDayWritable,
  isFuturePlanDayDate,
  isIsoDate,
  isWritableDayDate,
  latestWritableDayDate,
  nextIsoDate,
  nutritionHistoryHref,
  previousIsoDate,
  resolveStartDate,
  shiftIsoDate,
  todayHistoryDayHref,
  todayHomeHref,
  visibleTodayDate,
  WRITABLE_DAY_LOOKAHEAD,
  withDateQuery,
  writeStateFromDay,
} from "./model/dates";
export type { FoodShare, MealPlate } from "./model/days";

export { DIARY_DENSITY_COOKIE, parseDiaryDensity } from "./model/diary-density";
export {
  DIARY_RANGE_OPTIONS,
  diaryRangeStart,
  historyNeedsOlder,
} from "./model/diary-range";
export { ensureTodayDay } from "./model/ensure-today";
export { formatIsoDate, formatYearMonth, groupByMonth } from "./model/format";
export {
  classifyMealItemPatch,
  isLumpMealItem,
  LUMP_KCAL_MAX,
  LUMP_MACRO_MAX,
  LUMP_NAME_MAX,
  lumpHref,
  lumpMealItemSchema,
} from "./model/lump";
export type { DayWithMeals } from "./model/map";
export { parseDayHistoryPayload } from "./model/map";

export {
  mealItemRestoreBody,
  restoredMealItem,
} from "./model/meal-item-restore";
export { measureTrendLine } from "./model/measure-trend";
export {
  canShiftYearMonthForward,
  clampYearMonth,
  monthGrid,
  shiftYearMonth,
  WEEKDAY_LABELS,
  yearMonthFromIso,
} from "./model/month-grid";
export {
  copyMealsFrom,
  dayCreateClientIds,
  isTempId,
  mealItemFromFood,
  mealItemFromLump,
  replaceItemsFromTemplate,
  withAddedItem,
  withAddedItems,
  withBodyWeight,
  withCopiedDayTargets,
  withDayType,
  withMovedItem,
  withRemovedItem,
  withReplacedItem,
  withReplacedItems,
  withUpdatedItemGrams,
  withUpdatedLump,
  withWaist,
} from "./model/optimistic";
export { pickQuickLogMealId } from "./model/quick-log-meal";
export type { RecipeLine } from "./model/remaining";
export { mealsMatchRecipe, recipeFromTemplate } from "./model/remaining";

export {
  factFromDay,
  hiddenMealKcalFromDay,
  hiddenMealTypesFromDay,
  remainingFromDay,
  visibleMealsFromDay,
} from "./model/today-derived";
export { parseTodayOrder, TODAY_ORDER_COOKIE } from "./model/today-order";
export type { MacroGoals } from "./model/today-payload";
export {
  readAccountAgeDays,
  readCalendarToday,
  readCopyDays,
  readDay,
  readDayWritable,
  readEarlyHabit,
  readEarlyHabitSnapshot,
  readEnergyGoal,
  readEnergyGoalHint,
  readGymEnabled,
  readHabitBridge,
  readHabitBridgeSnapshot,
  readLastBodyWeight,
  readLastBodyWeightDate,
  readLastWaist,
  readLastWaistDate,
  readMacroGoals,
  readMealTemplateFillPromptDismissed,
  readNamedMeals,
  readPriorFoodLogDays,
  readPriorProteinHits,
  readRecipes,
  readRetentionTail,
  readReviewReady,
  readWeightSteady,
  readYesterdayExists,
  readYesterdayMealTypes,
} from "./model/today-payload";
export { clearTrainingFlip, readTrainingFlip } from "./model/training-flip";
export type { WeekSlot, WeekSnapshot } from "./model/week";
export {
  dayHasFood,
  parseWeekPayload,
  weekDates,
  weekHasEntries,
  weekSlotHref,
  weekWindow,
} from "./model/week";

export {
  DiaryDensityProvider,
  useDiaryDensity,
} from "./ui/diary-density-provider";
export { TodayOrderProvider } from "./ui/today-order-provider";
export {
  HISTORY_RANGE_OPTIONS,
  useCursorHistory,
} from "./ui/use-cursor-history";
