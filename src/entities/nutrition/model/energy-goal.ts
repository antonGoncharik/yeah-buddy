import {
  type EnergyDay,
  expenditureTrend,
  formatKcalPlain,
  KCAL_PER_BODY_KG,
  recentFoodLogOk,
} from "@/entities/ai/@x/nutrition";
import { formatSignedBodyWeight } from "@/entities/day/@x/nutrition";
import type {
  UserGoal,
  UserGoalPace,
  UserSex,
} from "@/entities/user/@x/nutrition";
import { calcKcalFromMacros, type Macros } from "./macros";
import { pluralDays } from "./metric-copy";
import { minGoalKcal, weeklyBodyRate } from "./profile-energy";
import {
  macroGoalsForTargetKcal,
  suggestFatGramsForProfile,
  type TrainingLoad,
  trainingExtraCarbsG,
} from "./suggest-protein";
import { WEEKLY_KG_CAP } from "./weekly-pace";

/** Weigh-ins this far apart before a goal offer. Two weeks, not one noisy week. */
export const ENERGY_GOAL_MIN_SPAN_DAYS = 14;

/** Days of diary loaded to find that span. */
export const ENERGY_GOAL_LOOKBACK_DAYS = 28;

/** Under this the current goal already matches the suggestion. */
export const ENERGY_GOAL_GAP_KCAL = 100;

/** Before this we do not nudge about expenditure on Today. */
export const ENERGY_GOAL_HINT_MIN_ACCOUNT_DAYS = 7;

/** Below this the log is too patchy to move the goal at all. */
const OFFER_MIN_COVERAGE = 0.75;

/** At this coverage the offer is the full correction, not a fraction of it. */
const OFFER_FULL_COVERAGE = 0.9;

/** At least this many food days in the weight window before moving macros. */
const OFFER_MIN_LOGGED_DAYS = 10;

/** Cap how far the rest-day kcal goal can jump per week (then trust still applies). */
const MAX_GOAL_SHIFT_KCAL_PER_WEEK = 175;

/** Under this the scale did not really move. */
const STEADY_KG = 0.15;

const MIN_GOAL_KCAL_FALLBACK = 1200;
const MAX_GOAL_KCAL = 4500;
const MAX_CARBS_G = 500;

export type EnergyGoalPlan = {
  expenditure: number;
  /** Rest-day kcal already saved in settings. */
  currentRestKcal: number;
  restKcal: number;
  /** Training-day kcal already saved in settings when gym mode is on. */
  currentTrainingKcal: number | null;
  /** Null when gym mode is off or training matches rest. */
  trainingKcal: number | null;
  goal: UserGoal;
  restCarbs: number;
  trainingCarbs: number;
  rest: Macros;
  training: Macros;
  delta: number;
  span: number;
};

/** What Today shows. The server recomputes carbs on «Поставить». */
export type EnergyGoalOffer = {
  expenditure: number;
  /** Null when an older cached payload has no rest-day baseline. */
  currentRestKcal: number | null;
  restKcal: number;
  /** Null when gym mode is off or an older cached payload has no training baseline. */
  currentTrainingKcal: number | null;
  /** Null when gym mode is off or training matches rest. */
  trainingKcal: number | null;
  goal: UserGoal;
  delta: number;
  span: number;
};

export function energyGoalOffer(input: {
  days: EnergyDay[];
  goal: UserGoal | null;
  sex: UserSex | null;
  goal_pace?: UserGoalPace | null;
  height_cm?: number | null;
  restProtein: number;
  restFat: number;
  restCarbs: number;
  trainingProtein: number;
  trainingFat: number;
  trainingCarbs?: number;
  dismissedKcal: number | null;
  training_load?: TrainingLoad;
  gymEnabled?: boolean;
}): EnergyGoalPlan | null {
  if (input.goal == null) {
    return null;
  }

  const energy = expenditureTrend(input.days);
  if (energy == null || energy.span < ENERGY_GOAL_MIN_SPAN_DAYS) {
    return null;
  }

  const windowDays = energy.span + 1;
  const coverage = windowDays > 0 ? energy.logged / windowDays : 0;
  if (
    coverage < OFFER_MIN_COVERAGE ||
    energy.logged < OFFER_MIN_LOGGED_DAYS ||
    !recentFoodLogOk(input.days, energy.to)
  ) {
    return null;
  }

  const gymEnabled = input.gymEnabled !== false;
  const load: TrainingLoad = !gymEnabled
    ? "home"
    : (input.training_load ??
      (input.trainingCarbs != null && input.trainingCarbs <= input.restCarbs
        ? "home"
        : "gym"));
  const extraCarbs = trainingExtraCarbsG({
    goal: input.goal,
    load,
  });
  const trainingDays =
    gymEnabled && extraCarbs > 0
      ? input.days.filter(
          (day) =>
            day.date >= energy.from &&
            day.date <= energy.to &&
            day.is_training_day === true,
        ).length
      : 0;
  const trainingShare =
    windowDays > 0 ? Math.min(1, trainingDays / windowDays) : 0;

  const currentKcal = calcKcalFromMacros(
    input.restProtein,
    input.restFat,
    input.restCarbs,
  );
  const currentTrainingKcal =
    gymEnabled && input.trainingCarbs != null
      ? calcKcalFromMacros(
          input.trainingProtein,
          input.trainingFat,
          input.trainingCarbs,
        )
      : null;

  // Expenditure is the weekly daily average across rest + training days.
  // Offset the rest-day target by the training-day carb bump weighted by
  // actual training frequency so the weekly average lands on the goal pace.
  const idealAvg =
    energy.kcal + goalShiftKcal(input.goal, energy.endKg, input.goal_pace);
  const ideal = clampGoalKcal(
    idealAvg - trainingShare * extraCarbs * 4,
    input.sex,
  );
  const maxShift = MAX_GOAL_SHIFT_KCAL_PER_WEEK * (energy.span / 7);
  const boundedIdeal = clampToward(currentKcal, ideal, maxShift);
  const trust =
    coverage >= OFFER_FULL_COVERAGE
      ? 1
      : (coverage - OFFER_MIN_COVERAGE) /
        (OFFER_FULL_COVERAGE - OFFER_MIN_COVERAGE);
  const target = clampGoalKcal(
    currentKcal + (boundedIdeal - currentKcal) * trust,
    input.sex,
  );
  const rest = macroGoalsForTargetKcal({
    targetKcal: target,
    weightKg: energy.endKg,
    goal: input.goal,
    sex: input.sex,
    height_cm: input.height_cm,
    currentProtein: input.restProtein,
    currentFat: input.restFat,
    kcalGap: ENERGY_GOAL_GAP_KCAL,
  });
  if (Math.abs(rest.kcal - currentKcal) < ENERGY_GOAL_GAP_KCAL) {
    return null;
  }
  if (
    input.dismissedKcal != null &&
    Math.abs(rest.kcal - input.dismissedKcal) < ENERGY_GOAL_GAP_KCAL
  ) {
    return null;
  }

  const trainingProtein = Math.max(input.trainingProtein, rest.protein);
  const fatCut = Math.max(0, input.restFat - rest.fat);
  const trainingFat = lowerFat(
    input.trainingFat,
    fatCut,
    input.sex,
    energy.endKg,
    input.goal,
    input.height_cm,
  );
  const trainingCarbs = Math.min(MAX_CARBS_G, rest.carbs + extraCarbs);
  const training: Macros = {
    protein: trainingProtein,
    fat: trainingFat,
    carbs: trainingCarbs,
    kcal: calcKcalFromMacros(trainingProtein, trainingFat, trainingCarbs),
  };
  const trainingKcal =
    gymEnabled && training.kcal !== rest.kcal ? training.kcal : null;

  return {
    expenditure: energy.kcal,
    currentRestKcal: currentKcal,
    restKcal: rest.kcal,
    currentTrainingKcal,
    trainingKcal,
    goal: input.goal,
    restCarbs: rest.carbs,
    trainingCarbs,
    rest: {
      protein: rest.protein,
      fat: rest.fat,
      carbs: rest.carbs,
      kcal: rest.kcal,
    },
    training,
    delta: energy.delta,
    span: energy.span,
  };
}

export function energyGoalPayload(
  plan: EnergyGoalPlan | null,
): EnergyGoalOffer | null {
  if (plan == null) {
    return null;
  }
  return {
    expenditure: plan.expenditure,
    currentRestKcal: plan.currentRestKcal,
    restKcal: plan.restKcal,
    currentTrainingKcal: plan.currentTrainingKcal,
    trainingKcal: plan.trainingKcal,
    goal: plan.goal,
    delta: plan.delta,
    span: plan.span,
  };
}

type EnergyGoalInputs = {
  days: EnergyDay[];
  goal: UserGoal | null;
  sex: UserSex | null;
  goal_pace?: UserGoalPace | null;
  height_cm?: number | null;
  restProtein: number;
  restFat: number;
  restCarbs: number;
  trainingProtein: number;
  trainingFat: number;
  trainingCarbs?: number;
  dismissedKcal: number | null;
  gymEnabled?: boolean;
};

/** One line on Today when the offer is not ready yet — what to log next. */
export function energyGoalHint(
  input: EnergyGoalInputs & { accountAgeDays: number | null },
): string | null {
  if (input.goal == null) {
    return null;
  }
  if (
    input.accountAgeDays != null &&
    input.accountAgeDays < ENERGY_GOAL_HINT_MIN_ACCOUNT_DAYS
  ) {
    return null;
  }

  const offerInput: EnergyGoalInputs = {
    days: input.days,
    goal: input.goal,
    sex: input.sex,
    goal_pace: input.goal_pace,
    height_cm: input.height_cm,
    restProtein: input.restProtein,
    restFat: input.restFat,
    restCarbs: input.restCarbs,
    trainingProtein: input.trainingProtein,
    trainingFat: input.trainingFat,
    trainingCarbs: input.trainingCarbs,
    dismissedKcal: input.dismissedKcal,
    gymEnabled: input.gymEnabled,
  };

  if (energyGoalOffer(offerInput) != null) {
    return null;
  }

  const withoutDismiss = energyGoalOffer({
    ...offerInput,
    dismissedKcal: null,
  });
  if (
    withoutDismiss != null &&
    input.dismissedKcal != null &&
    Math.abs(withoutDismiss.restKcal - input.dismissedKcal) <
      ENERGY_GOAL_GAP_KCAL
  ) {
    return null;
  }

  const weighIns = input.days.filter(
    (day) => day.body_weight != null && day.body_weight > 0,
  ).length;
  if (weighIns < 3) {
    return "Взвешивайся раз в неделю — по еде и весу посчитаем расход и предложим калории.";
  }

  const energy = expenditureTrend(input.days);
  if (energy == null || energy.span < ENERGY_GOAL_MIN_SPAN_DAYS) {
    return "Нужны взвешивания хотя бы через две недели — тогда предложим цель по факту.";
  }

  const windowDays = energy.span + 1;
  const coverage = windowDays > 0 ? energy.logged / windowDays : 0;
  if (coverage < OFFER_MIN_COVERAGE || energy.logged < OFFER_MIN_LOGGED_DAYS) {
    return "Записывай еду чаще в эти дни — расход считается по тарелке и весу.";
  }

  if (!recentFoodLogOk(input.days, energy.to)) {
    return "Запиши еду за последние дни — без этого расход не обновить.";
  }

  return null;
}

export function energyGoalLine(offer: EnergyGoalOffer): string {
  const burn = formatKcalPlain(offer.expenditure);
  const rest = formatKcalPlain(offer.restKcal);
  const training =
    offer.trainingKcal != null && offer.trainingKcal !== offer.restKcal
      ? formatKcalPlain(offer.trainingKcal)
      : null;
  const scale =
    Math.abs(offer.delta) < STEADY_KG
      ? "Вес стоит."
      : `Вес ${formatSignedBodyWeight(offer.delta)} кг за ${offer.span} ${pluralDays(offer.span)}.`;
  if (training != null) {
    if (offer.goal === "lose") {
      return `${scale} Расход около ${burn}. На сушку: ${rest} на отдыхе, ${training} в зал.`;
    }
    if (offer.goal === "gain") {
      return `${scale} Расход около ${burn}. На набор: ${rest} на отдыхе, ${training} в зал.`;
    }
    return `${scale} Расход около ${burn}. Держать: ${rest} на отдыхе, ${training} в зал.`;
  }
  if (offer.goal === "lose") {
    return `${scale} Расход около ${burn}. На сушку цель ${rest}.`;
  }
  if (offer.goal === "gain") {
    return `${scale} Расход около ${burn}. На набор цель ${rest}.`;
  }
  return `${scale} Расход около ${burn}. Держать около ${rest}.`;
}

function goalShiftKcal(
  goal: UserGoal,
  weightKg: number,
  pace: UserGoalPace | null | undefined,
): number {
  const weekly = weeklyBodyRate(goal, pace ?? null);
  if (weekly === 0 || !(weightKg > 0)) {
    return 0;
  }
  const cap = WEEKLY_KG_CAP[goal];
  const magnitude = Math.min(
    cap.max,
    Math.max(cap.min, Math.abs(weekly) * weightKg),
  );
  const signed = weekly < 0 ? -magnitude : magnitude;
  return Math.round((signed * KCAL_PER_BODY_KG) / 7);
}

function lowerFat(
  current: number,
  cut: number,
  sex: UserSex | null,
  weightKg: number,
  goal: UserGoal,
  heightCm?: number | null,
): number {
  if (cut <= 0) {
    return current;
  }
  const floor =
    suggestFatGramsForProfile({ sex, weightKg, goal, height_cm: heightCm }) ??
    35;
  const next = current - cut;
  if (next >= floor) {
    return next;
  }
  if (current <= floor) {
    return current;
  }
  return floor;
}

function clampGoalKcal(value: number, sex: UserSex | null): number {
  const floor = sex != null ? minGoalKcal(sex) : MIN_GOAL_KCAL_FALLBACK;
  if (value < floor) {
    return floor;
  }
  if (value > MAX_GOAL_KCAL) {
    return MAX_GOAL_KCAL;
  }
  return value;
}

function clampToward(current: number, ideal: number, maxDelta: number): number {
  if (!(maxDelta > 0) || !Number.isFinite(maxDelta)) {
    return ideal;
  }
  const diff = ideal - current;
  if (Math.abs(diff) <= maxDelta) {
    return ideal;
  }
  return current + Math.sign(diff) * maxDelta;
}
