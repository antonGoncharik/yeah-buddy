import { getUserCalendarToday } from "@/entities/day/@x/ai/index.server";

import { filterAndSortFoodsBySearch } from "@/entities/food/@x/ai";
import {
  getActiveMealTemplate,
  listFoods,
} from "@/entities/food/@x/ai/index.server";

import { isMealVisible } from "@/entities/nutrition/@x/ai";

import {
  listTemplates,
  readSessionBrief,
  readSlotWork,
} from "@/entities/workout/@x/ai/index.server";

import type { GeminiToolDeclaration } from "../gemini";
import { reviewPromptPayload } from "../prompt";
import { buildUserSignals } from "../user-signals";
import { assistantFoodQuery, assistantHistoryDays } from "./actions-public";

export const ASSISTANT_TOOL_DECLARATIONS: GeminiToolDeclaration[] = [
  {
    name: "read_history",
    description:
      "Дневник этого человека за 14, 30, 90 или 180 дней: еда, вес, талия, зал, подходы, рекорды. Записанные продукты, граммы и БЖУ бери отсюда. Старше 180 дней не отдаёт.",
    parameters: {
      type: "object",
      properties: {
        days: {
          type: "integer",
          description:
            "14, 30, 90 или 180. Короче, если хватает недавних дней. Старше 180 не бывает.",
        },
      },
      required: ["days"],
    },
  },
  {
    name: "read_meal_templates",
    description:
      "Шаблоны еды: день отдыха и день тренировки. id продукта, id строки, приём, граммы. Ничего не меняет.",
    parameters: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "read_workout_templates",
    description:
      "Шаблоны тренировок и открытая тренировка на сегодня. id шаблона, id упражнения, adjustable, status и work_sets. Ничего не меняет.",
    parameters: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "search_foods",
    description:
      "Продукты этого человека по названию. id и БЖУ на 100 г, чтобы предложить запись. Ничего не добавляет.",
    parameters: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Название или часть названия, 2–80 символов.",
        },
      },
      required: ["query"],
    },
  },
];

function plain<T>(value: T): Record<string, unknown> {
  return JSON.parse(JSON.stringify(value)) as Record<string, unknown>;
}

export async function runAssistantTool(
  userId: string,
  name: string,
  args: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  if (name === "read_history") {
    return plain(await readHistory(userId, args.days));
  }
  if (name === "read_meal_templates") {
    return plain(await readMealTemplates(userId));
  }
  if (name === "read_workout_templates") {
    return plain(await readWorkoutTemplates(userId));
  }
  if (name === "search_foods") {
    return plain(await searchFoods(userId, args.query));
  }
  return { error: "Нет такого инструмента." };
}

async function readHistory(userId: string, days: unknown) {
  const window = assistantHistoryDays(days);
  const signals = await buildUserSignals(userId, window);
  return {
    today: signals.today,
    days: window,
    diary: reviewPromptPayload(signals.brief),
    insights: signals.templateInsights,
    day_insight: signals.dayInsight,
  };
}

async function readMealTemplates(userId: string) {
  const today = await getUserCalendarToday(userId);
  const [rest, training] = await Promise.all([
    getActiveMealTemplate(userId, "rest"),
    getActiveMealTemplate(userId, "training"),
  ]);
  return {
    today,
    templates: [rest, training].flatMap((template) => {
      if (!template) {
        return [];
      }
      const trainingDay = template.day_type === "training";
      return [
        {
          day_type: template.day_type,
          name: template.name,
          items: template.items.map((item) => ({
            item_id: item.id,
            meal_type: item.meal_type,
            visible: isMealVisible(item.meal_type, trainingDay),
            food_id: item.food.id,
            name: item.food.name,
            grams: item.grams,
            protein_per_100: item.food.protein_per_100,
            fat_per_100: item.food.fat_per_100,
            carbs_per_100: item.food.carbs_per_100,
            kcal_per_100: item.food.kcal_per_100,
          })),
        },
      ];
    }),
  };
}

async function readWorkoutTemplates(userId: string) {
  const today = await getUserCalendarToday(userId);
  const [templates, open] = await Promise.all([
    listTemplates(userId),
    readSessionBrief(userId, today),
  ]);
  return {
    today,
    templates: templates.map((template) => ({
      template_id: template.id,
      name: template.name,
      kind: template.kind,
      active: template.is_active,
      exercises: template.exercises.map((exercise) => {
        const slot = template.slots.find(
          (item) => item.exercise_id === exercise.id,
        );
        const work = readSlotWork(slot);
        return {
          exercise_id: exercise.id,
          name: exercise.name,
          adjustable: work != null,
          sets: work?.sets ?? null,
          reps: work?.reps ?? null,
        };
      }),
    })),
    open_workout: open
      ? {
          status: open.status,
          can_add_set: open.status === "planned",
          exercises: open.exercises.map((exercise) => ({
            exercise_id: exercise.exercise_id,
            name: exercise.name,
            work_sets: exercise.work_sets,
          })),
        }
      : null,
  };
}

async function searchFoods(userId: string, query: unknown) {
  const needle = assistantFoodQuery(query);
  if (!needle) {
    return { foods: [] };
  }
  const rows = await listFoods(userId, "all", { search: needle, limit: 40 });
  return {
    foods: filterAndSortFoodsBySearch(rows, needle)
      .slice(0, 8)
      .map((food) => ({
        food_id: food.id,
        name: food.name,
        protein_per_100: food.protein_per_100,
        fat_per_100: food.fat_per_100,
        carbs_per_100: food.carbs_per_100,
        kcal_per_100: food.kcal_per_100,
        default_portion_g: food.default_portion_g,
      })),
  };
}
