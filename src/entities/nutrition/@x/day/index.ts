export type { EnergyGoalOffer } from "../../model/energy-goal";
export { PROTEIN_CLOSED_LABEL, proteinClosed } from "../../model/flavor";
export { dayCountsAsFoodLogged } from "../../model/food-logged-day";
export {
  goalStatus,
  kcalInGoal,
  kcalOverGoal,
  macroInGoal,
  proteinInGoal,
} from "../../model/macro-hit";
export type { Macros } from "../../model/nutrition-entry";
export {
  calcKcalFromMacros,
  calcMacrosFromPer100,
  DEFAULT_REST_MACRO_GOALS,
  DEFAULT_TRAINING_MACRO_GOALS,
  defaultMacroGoals,
  filledMealTypes,
  formatGrams,
  formatKcal,
  formatMacro,
  getMealOrder,
  isMealType,
  isMealVisible,
  isOnboardingGoal,
  MEAL_DISPLAY_ORDER,
  mealExistsReplace,
  roundMacros,
  shareMealLine,
  sumMeals,
} from "../../model/nutrition-entry";
export type {
  CopyDayHint,
  Day,
  DayHistoryRow,
  DayType,
  Food,
  Meal,
  MealItem,
  MealTemplateDetail,
  MealType,
  NamedMealHint,
} from "../../model/types";
