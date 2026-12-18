import { z } from "zod";

export const ASSISTANT_MEAL_TYPES = [
  "breakfast",
  "lunch",
  "snack",
  "dinner",
  "pre_workout",
  "post_workout",
] as const;

export const ASSISTANT_ACTION_KINDS = [
  "log_food",
  "add_template_food",
  "set_template_grams",
  "add_workout_set",
  "set_workout_sets",
] as const;

export const ASSISTANT_ACTION_MAX = 3;

const mealTypeSchema = z.enum(ASSISTANT_MEAL_TYPES);
const dayTypeSchema = z.enum(["rest", "training"]);
const idSchema = z.string().uuid();
const gramsSchema = z.number().int().min(1).max(1500);

export const assistantActionSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("log_food"),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    meal_type: mealTypeSchema,
    food_id: idSchema,
    grams: gramsSchema,
  }),
  z.object({
    kind: z.literal("add_template_food"),
    day_type: dayTypeSchema,
    meal_type: mealTypeSchema,
    food_id: idSchema,
    grams: gramsSchema,
  }),
  z.object({
    kind: z.literal("set_template_grams"),
    item_id: idSchema,
    grams: gramsSchema,
  }),
  z.object({
    kind: z.literal("add_workout_set"),
    exercise_id: idSchema,
  }),
  z.object({
    kind: z.literal("set_workout_sets"),
    template_id: idSchema,
    exercise_id: idSchema,
    sets: z.number().int().min(1).max(12),
    reps: z.number().int().min(1).max(200),
  }),
]);

export type AssistantAction = z.infer<typeof assistantActionSchema>;

export type AssistantActionCard = {
  id: string;
  title: string;
  detail: string;
  confirmLabel: string;
  payload: AssistantAction;
};

export const ASSISTANT_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    answer: { type: "string" },
    actions: {
      type: "array",
      maxItems: ASSISTANT_ACTION_MAX,
      items: {
        type: "object",
        properties: {
          kind: { type: "string", enum: [...ASSISTANT_ACTION_KINDS] },
          date: { type: "string" },
          meal_type: { type: "string", enum: [...ASSISTANT_MEAL_TYPES] },
          day_type: { type: "string", enum: ["rest", "training"] },
          food_id: { type: "string" },
          item_id: { type: "string" },
          template_id: { type: "string" },
          exercise_id: { type: "string" },
          grams: { type: "integer" },
          sets: { type: "integer" },
          reps: { type: "integer" },
        },
        required: ["kind"],
      },
    },
  },
  required: ["answer", "actions"],
} as const;

function roundCount(value: unknown): unknown {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.round(value)
    : value;
}

export function parseProposedAction(value: unknown): AssistantAction | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  const record = { ...(value as Record<string, unknown>) };
  record.grams = roundCount(record.grams);
  record.sets = roundCount(record.sets);
  record.reps = roundCount(record.reps);
  const parsed = assistantActionSchema.safeParse(record);
  return parsed.success ? parsed.data : null;
}

/** Up to six candidates; the server keeps at most three that still exist. */
export function readModelActions(value: unknown): AssistantAction[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const actions: AssistantAction[] = [];
  for (const item of value) {
    if (actions.length >= 6) {
      break;
    }
    const parsed = parseProposedAction(item);
    if (parsed) {
      actions.push(parsed);
    }
  }
  return actions;
}

function parseAnswerObject(raw: string): unknown {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start < 0 || end <= start) {
      return null;
    }
    try {
      return JSON.parse(trimmed.slice(start, end + 1));
    } catch {
      return null;
    }
  }
}

export function readModelActionsFromAnswer(raw: string): AssistantAction[] {
  const parsed = parseAnswerObject(raw);
  if (!parsed || typeof parsed !== "object" || !("actions" in parsed)) {
    return [];
  }
  return readModelActions(parsed.actions);
}

export function assistantActionId(payload: AssistantAction): string {
  const raw = JSON.stringify(payload);
  let hash = 2166136261;
  for (let index = 0; index < raw.length; index += 1) {
    hash ^= raw.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

export function assistantHistoryDays(value: unknown): 14 | 30 | 90 | 180 {
  const days = typeof value === "number" ? value : Number(value);
  if (days === 14 || days === 30 || days === 90 || days === 180) {
    return days;
  }
  if (!Number.isFinite(days)) {
    return 14;
  }
  if (days >= 120) {
    return 180;
  }
  if (days >= 60) {
    return 90;
  }
  if (days >= 22) {
    return 30;
  }
  return 14;
}

export function assistantFoodQuery(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const query = value.trim().slice(0, 80);
  return query.length >= 2 ? query : null;
}

const CARD_NOTE = "Само не запишется.";

export function logFoodCardCopy(input: {
  grams: number;
  name: string;
  mealLabel: string;
}): Pick<AssistantActionCard, "title" | "detail" | "confirmLabel"> {
  return {
    title: `${input.grams} г ${input.name} в ${input.mealLabel.toLocaleLowerCase("ru")}`,
    detail: `Сегодня, в дневник. ${CARD_NOTE}`,
    confirmLabel: "Записать",
  };
}

export function templateFoodCardCopy(input: {
  grams: number;
  name: string;
  mealLabel: string;
  dayLabel: string;
}): Pick<AssistantActionCard, "title" | "detail" | "confirmLabel"> {
  return {
    title: `${input.grams} г ${input.name} в ${input.mealLabel.toLocaleLowerCase("ru")}`,
    detail: `Шаблон ${input.dayLabel}. ${CARD_NOTE}`,
    confirmLabel: "Добавить в шаблон",
  };
}

export function templateGramsCardCopy(input: {
  grams: number;
  name: string;
  mealLabel: string;
  dayLabel: string;
  previousGrams: number;
}): Pick<AssistantActionCard, "title" | "detail" | "confirmLabel"> {
  return {
    title: `${input.name} в шаблоне: ${input.grams} г`,
    detail: `${input.dayLabel}, ${input.mealLabel.toLocaleLowerCase("ru")}. Было ${input.previousGrams} г. ${CARD_NOTE}`,
    confirmLabel: "Изменить шаблон",
  };
}

export function workoutSetCardCopy(
  name: string,
): Pick<AssistantActionCard, "title" | "detail" | "confirmLabel"> {
  return {
    title: `Ещё один рабочий подход: ${name}`,
    detail: `Открытая тренировка. ${CARD_NOTE}`,
    confirmLabel: "Добавить подход",
  };
}

export function workoutTemplateCardCopy(input: {
  templateName: string;
  exerciseName: string;
  sets: number;
  reps: number;
  previousSets: number;
  previousReps: number;
}): Pick<AssistantActionCard, "title" | "detail" | "confirmLabel"> {
  return {
    title: `В шаблоне «${input.templateName}»: ${input.exerciseName} ${input.sets}×${input.reps}`,
    detail: `Сейчас ${input.previousSets}×${input.previousReps}. ${CARD_NOTE}`,
    confirmLabel: "Обновить шаблон",
  };
}
