import { MEAL_DISPLAY_ORDER } from "@/entities/nutrition";
import type {
  ShareMealDayPreview,
  ShareMealPreview,
  SharePackSummary,
} from "@/entities/share";
import {
  defaultMealsTitle,
  defaultMealTitle,
  defaultWorkoutsTitle,
  formulaHint,
  isSharePackKind,
  type MealPackPayload,
  type MealsPackPayload,
  mealDayTotals,
  packPoster,
  parseSharePayload,
  type SharePackKind,
  type SharePackPayload,
  type WorkoutsPackPayload,
} from "@/entities/share";
import { fillFormulas } from "@/entities/workout";
import { getPackShareUrl } from "@/features/telegram/@x/share/index.server";

const TITLE_MAX = 60;

export type PackRow = {
  id: string;
  owner_user_id: string;
  source_pack_id: string | null;
  kind: SharePackKind;
  token: string;
  title: string;
  payload: SharePackPayload;
  revoked_at: string | null;
  created_at: string;
};

export async function toSummary(
  pack: PackRow,
  userId: string,
): Promise<SharePackSummary> {
  const mine = pack.owner_user_id === userId;
  const published = mine && pack.source_pack_id == null;
  const shareUrl =
    published && !pack.revoked_at ? await getPackShareUrl(pack.token) : null;
  return {
    id: pack.id,
    token: pack.token,
    kind: pack.kind,
    title: pack.title,
    hint: packPoster(pack.kind, pack.payload),
    created_at: pack.created_at,
    revoked: Boolean(pack.revoked_at),
    mine,
    received: pack.source_pack_id != null,
    share_url: shareUrl,
  };
}

export function mealsPreview(payload: MealsPackPayload): {
  goals: MealsPackPayload["goals"];
  days: ShareMealDayPreview[];
} {
  return {
    goals: payload.goals,
    days: payload.templates.map((day) => {
      const totals = mealDayTotals(day.items);
      const byMeal = new Map<
        MealsPackPayload["templates"][number]["items"][number]["meal_type"],
        Array<{ name: string; grams: number }>
      >();
      for (const item of day.items) {
        const current = byMeal.get(item.meal_type) ?? [];
        current.push({ name: item.food_name, grams: item.grams });
        byMeal.set(item.meal_type, current);
      }
      return {
        day_type: day.day_type,
        ...totals,
        meals: MEAL_DISPLAY_ORDER.flatMap((mealType) => {
          const items = byMeal.get(mealType);
          if (!items || items.length === 0) {
            return [];
          }
          return [{ meal_type: mealType, items }];
        }),
      };
    }),
  };
}

export function workoutsPreview(payload: WorkoutsPackPayload): {
  formula_hint: string;
  days: Array<{
    name: string;
    kind: WorkoutsPackPayload["templates"][number]["kind"];
    exercises: string[];
  }>;
} {
  return {
    formula_hint: formulaHint(fillFormulas(payload.formulas)),
    days: payload.templates.map((day) => ({
      name: day.name,
      kind: day.kind,
      exercises: day.exercises,
    })),
  };
}

export function mapPackRow(row: Record<string, unknown>): PackRow | null {
  if (typeof row.id !== "string" || typeof row.token !== "string") {
    return null;
  }
  if (!isSharePackKind(row.kind)) {
    return null;
  }
  const payload = parseSharePayload(row.kind, row.payload);
  if (!payload) {
    return null;
  }

  return {
    id: row.id,
    owner_user_id: String(row.owner_user_id),
    source_pack_id:
      typeof row.source_pack_id === "string" ? row.source_pack_id : null,
    kind: row.kind,
    token: row.token,
    title: String(row.title ?? ""),
    payload,
    revoked_at: typeof row.revoked_at === "string" ? row.revoked_at : null,
    created_at: String(row.created_at),
  };
}

export function mealPreview(payload: MealPackPayload): ShareMealPreview {
  const totals = mealDayTotals(
    payload.items.map((item) => ({
      meal_type: payload.meal_type,
      food_name: item.food_name,
      food_state: item.food_state,
      protein_per_100: item.protein_per_100,
      fat_per_100: item.fat_per_100,
      carbs_per_100: item.carbs_per_100,
      grams: item.grams,
    })),
  );
  return {
    name: payload.name,
    meal_type: payload.meal_type,
    ...totals,
    items: payload.items.map((item) => ({
      name: item.food_name,
      grams: item.grams,
    })),
  };
}

export function resolveTitle(
  raw: string | undefined,
  kind: SharePackKind,
  payload: SharePackPayload,
): string {
  const trimmed = raw?.trim() ?? "";
  if (trimmed !== "") {
    return trimmed.slice(0, TITLE_MAX);
  }

  if (kind === "meals") {
    return defaultMealsTitle(payload as MealsPackPayload).slice(0, TITLE_MAX);
  }
  if (kind === "workouts") {
    return defaultWorkoutsTitle(payload as WorkoutsPackPayload).slice(
      0,
      TITLE_MAX,
    );
  }

  return defaultMealTitle(payload as MealPackPayload).slice(0, TITLE_MAX);
}
