import {
  addMealItem,
  getDayByDate,
  getUserCalendarToday,
  PastDayLockedError,
} from "@/entities/day/@x/ai/index.server";

import {
  addTemplateItem,
  FoodNotFoundError,
  getActiveMealTemplate,
  getFood,
  getTemplateItem,
  MealTemplateItemNotFoundError,
  TemplateMealHiddenError,
  updateTemplateItemGrams,
} from "@/entities/food/@x/ai/index.server";

import type { DayType, MealTemplateDetail } from "@/entities/nutrition/@x/ai";
import { getMealLabel, isMealVisible } from "@/entities/nutrition/@x/ai";

import {
  appendSessionWorkSet,
  getTemplate,
  readSessionBrief,
  replaceSlotWork,
  saveTemplateSlotWork,
} from "@/entities/workout/@x/ai/index.server";

import {
  ASSISTANT_ACTION_MAX,
  type AssistantAction,
  type AssistantActionCard,
  assistantActionId,
  assistantActionSchema,
  logFoodCardCopy,
  templateFoodCardCopy,
  templateGramsCardCopy,
  workoutSetCardCopy,
  workoutTemplateCardCopy,
} from "./actions-public";
import {
  ASSISTANT_ACTION_CLOSED,
  ASSISTANT_ACTION_FAILED,
  ASSISTANT_ACTION_MISSING,
  ASSISTANT_ACTION_NO_DAY,
} from "./copy";

export class AssistantActionError extends Error {
  readonly status: 400 | 404 | 409;

  constructor(status: 400 | 404 | 409, message: string) {
    super(message);
    this.name = "AssistantActionError";
    this.status = status;
  }
}

export async function resolveAssistantActions(
  userId: string,
  proposed: AssistantAction[],
): Promise<AssistantActionCard[]> {
  const today = await getUserCalendarToday(userId);
  const templates = await loadMealTemplates(userId);
  const cards: AssistantActionCard[] = [];
  const seen = new Set<string>();
  for (const item of proposed) {
    if (cards.length >= ASSISTANT_ACTION_MAX) {
      break;
    }
    const card = await resolveOne(userId, today, templates, item);
    if (!card || seen.has(card.id)) {
      continue;
    }
    seen.add(card.id);
    cards.push(card);
  }
  return cards;
}

export async function applyAssistantAction(
  userId: string,
  raw: unknown,
): Promise<{ message: string }> {
  const parsed = assistantActionSchema.safeParse(raw);
  if (!parsed.success) {
    throw new AssistantActionError(400, ASSISTANT_ACTION_FAILED);
  }
  return applyParsed(userId, parsed.data);
}

async function loadMealTemplates(
  userId: string,
): Promise<MealTemplateDetail[]> {
  const [rest, training] = await Promise.all([
    getActiveMealTemplate(userId, "rest"),
    getActiveMealTemplate(userId, "training"),
  ]);
  return [rest, training].flatMap((template) => (template ? [template] : []));
}

async function resolveOne(
  userId: string,
  today: string,
  templates: MealTemplateDetail[],
  proposed: AssistantAction,
): Promise<AssistantActionCard | null> {
  if (proposed.kind === "log_food") {
    return resolveLogFood(userId, today, proposed);
  }
  if (proposed.kind === "add_template_food") {
    return resolveTemplateFood(userId, templates, proposed);
  }
  if (proposed.kind === "set_template_grams") {
    return resolveTemplateGrams(templates, userId, proposed);
  }
  if (proposed.kind === "add_workout_set") {
    return resolveWorkoutSet(userId, today, proposed);
  }
  return resolveWorkoutTemplate(userId, proposed);
}

function card(
  payload: AssistantAction,
  copy: Pick<AssistantActionCard, "title" | "detail" | "confirmLabel">,
): AssistantActionCard {
  return { id: assistantActionId(payload), payload, ...copy };
}

async function resolveLogFood(
  userId: string,
  today: string,
  proposed: AssistantAction,
): Promise<AssistantActionCard | null> {
  if (
    proposed.kind !== "log_food" ||
    proposed.date !== today ||
    !proposed.meal_type ||
    !proposed.food_id ||
    proposed.grams == null
  ) {
    return null;
  }
  const day = await getDayByDate(userId, today);
  const meal = day?.meals.find((item) => item.meal_type === proposed.meal_type);
  if (
    !day ||
    !meal ||
    !isMealVisible(proposed.meal_type, day.is_training_day)
  ) {
    return null;
  }
  const food = await getFood(userId, proposed.food_id);
  if (!food) {
    return null;
  }
  const payload: AssistantAction = {
    kind: "log_food",
    date: today,
    meal_type: proposed.meal_type,
    food_id: food.id,
    grams: proposed.grams,
  };
  return card(
    payload,
    logFoodCardCopy({
      grams: payload.grams,
      name: food.name,
      mealLabel: getMealLabel(payload.meal_type),
    }),
  );
}

async function resolveTemplateFood(
  userId: string,
  templates: MealTemplateDetail[],
  proposed: AssistantAction,
): Promise<AssistantActionCard | null> {
  if (
    proposed.kind !== "add_template_food" ||
    !("day_type" in proposed) ||
    !proposed.meal_type ||
    !proposed.food_id ||
    proposed.grams == null ||
    !isMealVisible(proposed.meal_type, proposed.day_type === "training")
  ) {
    return null;
  }
  const template = templates.find(
    (item) => item.day_type === proposed.day_type,
  );
  const existing = template?.items.find(
    (item) =>
      item.meal_type === proposed.meal_type &&
      item.food_id === proposed.food_id,
  );
  if (existing) {
    if (existing.grams === proposed.grams) {
      return null;
    }
    return card(
      {
        kind: "set_template_grams",
        item_id: existing.id,
        grams: proposed.grams,
      },
      templateGramsCardCopy({
        grams: proposed.grams,
        name: existing.food.name,
        mealLabel: getMealLabel(existing.meal_type),
        dayLabel: dayName(proposed.day_type),
        previousGrams: existing.grams,
      }),
    );
  }
  const food = await getFood(userId, proposed.food_id);
  if (!food) {
    return null;
  }
  const payload: AssistantAction = {
    kind: "add_template_food",
    day_type: proposed.day_type,
    meal_type: proposed.meal_type,
    food_id: food.id,
    grams: proposed.grams,
  };
  return card(
    payload,
    templateFoodCardCopy({
      grams: payload.grams,
      name: food.name,
      mealLabel: getMealLabel(payload.meal_type),
      dayLabel: dayPhrase(payload.day_type),
    }),
  );
}

async function resolveTemplateGrams(
  templates: MealTemplateDetail[],
  userId: string,
  proposed: AssistantAction,
): Promise<AssistantActionCard | null> {
  if (proposed.kind !== "set_template_grams") {
    return null;
  }
  const item = await getTemplateItem(userId, proposed.item_id);
  if (!item || item.grams === proposed.grams) {
    return null;
  }
  const template = templates.find((entry) => entry.id === item.template_id);
  return card(
    {
      kind: "set_template_grams",
      item_id: item.id,
      grams: proposed.grams,
    },
    templateGramsCardCopy({
      grams: proposed.grams,
      name: item.food.name,
      mealLabel: getMealLabel(item.meal_type),
      dayLabel: template ? dayName(template.day_type) : "Шаблон",
      previousGrams: item.grams,
    }),
  );
}

async function resolveWorkoutSet(
  userId: string,
  today: string,
  proposed: AssistantAction,
): Promise<AssistantActionCard | null> {
  if (proposed.kind !== "add_workout_set") {
    return null;
  }
  const open = await readSessionBrief(userId, today);
  const exercise = open?.exercises.find(
    (item) => item.exercise_id === proposed.exercise_id,
  );
  if (open?.status !== "planned" || !exercise || exercise.work_sets < 1) {
    return null;
  }
  return card(
    { kind: "add_workout_set", exercise_id: exercise.exercise_id },
    workoutSetCardCopy(exercise.name),
  );
}

async function resolveWorkoutTemplate(
  userId: string,
  proposed: AssistantAction,
): Promise<AssistantActionCard | null> {
  if (proposed.kind !== "set_workout_sets") {
    return null;
  }
  const template = await getTemplate(userId, proposed.template_id);
  if (!template) {
    return null;
  }
  const next = replaceSlotWork(
    template,
    proposed.exercise_id,
    proposed.sets,
    proposed.reps,
  );
  if (!next || next.unchanged) {
    return null;
  }
  return card(
    {
      kind: "set_workout_sets",
      template_id: template.id,
      exercise_id: proposed.exercise_id,
      sets: proposed.sets,
      reps: proposed.reps,
    },
    workoutTemplateCardCopy({
      templateName: next.templateName,
      exerciseName: next.exerciseName,
      sets: proposed.sets,
      reps: proposed.reps,
      previousSets: next.previousSets,
      previousReps: next.previousReps,
    }),
  );
}

async function applyParsed(
  userId: string,
  action: AssistantAction,
): Promise<{ message: string }> {
  if (action.kind === "log_food") {
    return applyLogFood(userId, action);
  }
  if (action.kind === "add_template_food") {
    return applyTemplateFood(userId, action);
  }
  if (action.kind === "set_template_grams") {
    return applyTemplateGrams(userId, action);
  }
  if (action.kind === "add_workout_set") {
    return applyWorkoutSet(userId, action);
  }
  return applyWorkoutTemplate(userId, action);
}

async function applyLogFood(
  userId: string,
  action: Extract<AssistantAction, { kind: "log_food" }>,
): Promise<{ message: string }> {
  const today = await getUserCalendarToday(userId);
  if (action.date !== today) {
    throw new AssistantActionError(409, ASSISTANT_ACTION_NO_DAY);
  }
  const day = await getDayByDate(userId, today);
  const meal = day?.meals.find((item) => item.meal_type === action.meal_type);
  if (!day || !meal) {
    throw new AssistantActionError(409, ASSISTANT_ACTION_NO_DAY);
  }
  const food = await getFood(userId, action.food_id);
  if (!food) {
    throw new AssistantActionError(404, "Продукт не найден.");
  }
  try {
    await addMealItem(userId, meal.id, food.id, action.grams);
  } catch (error) {
    if (error instanceof PastDayLockedError) {
      throw new AssistantActionError(409, error.message);
    }
    if (error instanceof Error && error.message === "Food not found") {
      throw new AssistantActionError(404, "Продукт не найден.");
    }
    if (error instanceof Error && error.message === "Meal not found") {
      throw new AssistantActionError(404, ASSISTANT_ACTION_MISSING);
    }
    throw error;
  }
  return {
    message: `Записано: ${action.grams} г ${food.name} в ${getMealLabel(action.meal_type).toLocaleLowerCase("ru")}.`,
  };
}

async function applyTemplateFood(
  userId: string,
  action: Extract<AssistantAction, { kind: "add_template_food" }>,
): Promise<{ message: string }> {
  if (!isMealVisible(action.meal_type, action.day_type === "training")) {
    throw new AssistantActionError(404, ASSISTANT_ACTION_MISSING);
  }
  try {
    const item = await addTemplateItem(userId, action.day_type, {
      mealType: action.meal_type,
      foodId: action.food_id,
      grams: action.grams,
    });
    return {
      message: `Добавлено в шаблон: ${action.grams} г ${item.food.name}, ${getMealLabel(action.meal_type).toLocaleLowerCase("ru")}.`,
    };
  } catch (error) {
    if (
      error instanceof FoodNotFoundError ||
      error instanceof TemplateMealHiddenError
    ) {
      throw new AssistantActionError(404, error.message);
    }
    throw error;
  }
}

async function applyTemplateGrams(
  userId: string,
  action: Extract<AssistantAction, { kind: "set_template_grams" }>,
): Promise<{ message: string }> {
  try {
    const item = await updateTemplateItemGrams(
      userId,
      action.item_id,
      action.grams,
    );
    return {
      message: `В шаблоне теперь ${action.grams} г ${item.food.name}.`,
    };
  } catch (error) {
    if (
      error instanceof MealTemplateItemNotFoundError ||
      error instanceof FoodNotFoundError
    ) {
      throw new AssistantActionError(404, error.message);
    }
    throw error;
  }
}

async function applyWorkoutSet(
  userId: string,
  action: Extract<AssistantAction, { kind: "add_workout_set" }>,
): Promise<{ message: string }> {
  const today = await getUserCalendarToday(userId);
  const open = await readSessionBrief(userId, today);
  const exercise = open?.exercises.find(
    (item) => item.exercise_id === action.exercise_id,
  );
  if (!open || !exercise) {
    throw new AssistantActionError(404, ASSISTANT_ACTION_MISSING);
  }
  if (open.status !== "planned") {
    throw new AssistantActionError(409, ASSISTANT_ACTION_CLOSED);
  }
  try {
    const saved = await appendSessionWorkSet(
      userId,
      open.session_id,
      exercise.session_exercise_id,
    );
    if (!saved) {
      throw new AssistantActionError(404, ASSISTANT_ACTION_MISSING);
    }
  } catch (error) {
    if (error instanceof AssistantActionError) {
      throw error;
    }
    if (error instanceof Error && error.message.includes("открытой")) {
      throw new AssistantActionError(409, ASSISTANT_ACTION_CLOSED);
    }
    if (
      error instanceof Error &&
      (error.message.includes("не найдено") ||
        error.message.includes("Нет рабочего"))
    ) {
      throw new AssistantActionError(404, ASSISTANT_ACTION_MISSING);
    }
    throw error;
  }
  return { message: `Добавлен подход: ${exercise.name}.` };
}

async function applyWorkoutTemplate(
  userId: string,
  action: Extract<AssistantAction, { kind: "set_workout_sets" }>,
): Promise<{ message: string }> {
  const saved = await saveTemplateSlotWork(
    userId,
    action.template_id,
    action.exercise_id,
    action.sets,
    action.reps,
  );
  if (!saved) {
    throw new AssistantActionError(404, ASSISTANT_ACTION_MISSING);
  }
  if (saved.unchanged) {
    return {
      message: `В шаблоне «${saved.templateName}» уже ${action.sets}×${action.reps}.`,
    };
  }
  return {
    message: `В шаблоне «${saved.templateName}»: ${saved.exerciseName} ${action.sets}×${action.reps}.`,
  };
}

function dayName(dayType: DayType): string {
  return dayType === "training" ? "День тренировки" : "День отдыха";
}

function dayPhrase(dayType: DayType): string {
  return dayType === "training" ? "дня тренировки" : "дня отдыха";
}
