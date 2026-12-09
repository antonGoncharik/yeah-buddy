import type {
  DayType,
  Food,
  MealItem,
  MealTemplateDetail,
  MealType,
} from "@/entities/nutrition/@x/day";
import {
  calcMacrosFromPer100,
  defaultMacroGoals,
  getMealOrder,
  MEAL_DISPLAY_ORDER,
  roundMacros,
} from "@/entities/nutrition/@x/day";
import { isTempId, tempId } from "@/shared/api";
import { lumpStoredPortion } from "./lump";
import type { DayWithMeals } from "./map";

export { isTempId, tempId };

export function mealItemFromFood({
  mealId,
  food,
  grams,
}: {
  mealId: string;
  food: Pick<
    Food,
    | "id"
    | "name"
    | "protein_per_100"
    | "fat_per_100"
    | "carbs_per_100"
    | "kcal_per_100"
  > &
    Partial<Pick<Food, "default_portion_g" | "default_portion_label">>;
  grams: number;
}): MealItem {
  const item = mealItemFromMacros({
    mealId,
    foodId: food.id,
    name: food.name,
    grams,
    per100: {
      protein: food.protein_per_100,
      fat: food.fat_per_100,
      carbs: food.carbs_per_100,
      kcal: food.kcal_per_100,
    },
  });
  if (
    food.default_portion_g === undefined &&
    food.default_portion_label === undefined
  ) {
    return item;
  }
  return {
    ...item,
    default_portion_g: food.default_portion_g ?? null,
    default_portion_label: food.default_portion_label ?? null,
  };
}

export function mealItemFromLump(
  mealId: string,
  input: {
    name: string;
    protein: number;
    fat: number;
    carbs: number;
    kcal?: number;
    grams?: number;
  },
): MealItem {
  const stored = lumpStoredPortion(input, input.grams);
  return mealItemFromMacros({
    mealId,
    foodId: null,
    name: input.name,
    grams: stored.grams,
    per100: stored.per100,
  });
}

export function mealItemFromMacros({
  mealId,
  foodId,
  name,
  grams,
  per100,
}: {
  mealId: string;
  foodId: string | null;
  name: string;
  grams: number;
  per100: { protein: number; fat: number; carbs: number; kcal: number };
}): MealItem {
  const macros = roundMacros(calcMacrosFromPer100(per100, grams));
  const now = new Date().toISOString();
  return {
    id: tempId("item"),
    user_id: "",
    meal_id: mealId,
    food_id: foodId,
    name_snapshot: name,
    grams,
    protein: macros.protein,
    fat: macros.fat,
    carbs: macros.carbs,
    kcal: macros.kcal,
    per_100_snapshot: per100,
    created_at: now,
    updated_at: now,
  };
}

export function withDayType(
  day: DayWithMeals,
  dayType: DayType,
  targets: {
    protein: number;
    fat: number;
    carbs: number;
    kcal: number;
  },
): DayWithMeals {
  return {
    ...day,
    is_training_day: dayType === "training",
    target_protein: targets.protein,
    target_fat: targets.fat,
    target_carbs: targets.carbs,
    target_kcal: targets.kcal,
  };
}

export function withBodyWeight(
  day: DayWithMeals,
  bodyWeight: number | null,
): DayWithMeals {
  return { ...day, body_weight: bodyWeight };
}

export function withWaist(
  day: DayWithMeals,
  waistCm: number | null,
): DayWithMeals {
  return { ...day, waist_cm: waistCm };
}

export function withRemovedItem(
  day: DayWithMeals,
  itemId: string,
): DayWithMeals {
  return mapMealsWithItem(day, itemId, (items, index) => {
    const next = items.slice();
    next.splice(index, 1);
    return next;
  });
}

export function withClearedItems(day: DayWithMeals): DayWithMeals {
  return {
    ...day,
    meals: day.meals.map((meal) => ({ ...meal, items: [] })),
  };
}

export function withAddedItem(
  day: DayWithMeals,
  mealId: string,
  item: MealItem,
): DayWithMeals {
  return {
    ...day,
    meals: day.meals.map((meal) =>
      meal.id === mealId ? { ...meal, items: [...meal.items, item] } : meal,
    ),
  };
}

export function withAddedItems(
  day: DayWithMeals,
  mealId: string,
  items: MealItem[],
): DayWithMeals {
  if (items.length === 0) {
    return day;
  }
  return {
    ...day,
    meals: day.meals.map((meal) =>
      meal.id === mealId ? { ...meal, items: [...meal.items, ...items] } : meal,
    ),
  };
}

export function withMovedItem(
  day: DayWithMeals,
  itemId: string,
  mealId: string,
): DayWithMeals {
  let moved: MealItem | null = null;
  const stripped = day.meals.map((meal) => ({
    ...meal,
    items: meal.items.filter((item) => {
      if (item.id !== itemId) {
        return true;
      }
      moved = { ...item, meal_id: mealId };
      return false;
    }),
  }));
  if (!moved || !stripped.some((meal) => meal.id === mealId)) {
    return day;
  }
  const next = moved;
  return {
    ...day,
    meals: stripped.map((meal) =>
      meal.id === mealId ? { ...meal, items: [...meal.items, next] } : meal,
    ),
  };
}

export function withReplacedItem(
  day: DayWithMeals,
  itemId: string,
  next: MealItem,
): DayWithMeals {
  return mapMealsWithItem(day, itemId, (items, index) => {
    const merged = retainFoodPortion(items[index], next);
    if (items[index] === merged) {
      return items;
    }
    const copy = items.slice();
    copy[index] = merged;
    return copy;
  });
}

export function withReplacedItems(
  day: DayWithMeals,
  replacements: Map<string, MealItem>,
): DayWithMeals {
  if (replacements.size === 0) {
    return day;
  }
  let changed = false;
  const meals = day.meals.map((meal) => {
    let nextItems: MealItem[] | null = null;
    for (let index = 0; index < meal.items.length; index += 1) {
      const item = meal.items[index];
      const next = item ? replacements.get(item.id) : undefined;
      if (next == null) {
        continue;
      }
      const merged = retainFoodPortion(item, next);
      if (merged === item) {
        continue;
      }
      nextItems ??= meal.items.slice();
      nextItems[index] = merged;
    }
    if (nextItems == null) {
      return meal;
    }
    changed = true;
    return { ...meal, items: nextItems };
  });
  return changed ? { ...day, meals } : day;
}

export function withUpdatedItemGrams(
  day: DayWithMeals,
  itemId: string,
  grams: number,
): DayWithMeals {
  return mapMealsWithItem(day, itemId, (items, index) => {
    const item = items[index];
    if (!item) {
      return items;
    }
    const macros = roundMacros(
      calcMacrosFromPer100(item.per_100_snapshot, grams),
    );
    const copy = items.slice();
    copy[index] = {
      ...item,
      grams,
      protein: macros.protein,
      fat: macros.fat,
      carbs: macros.carbs,
      kcal: macros.kcal,
    };
    return copy;
  });
}

export function withUpdatedLump(
  day: DayWithMeals,
  itemId: string,
  input: {
    name: string;
    protein: number;
    fat: number;
    carbs: number;
    kcal?: number;
    grams?: number;
  },
): DayWithMeals {
  return mapMealsWithItem(day, itemId, (items, index) => {
    const item = items[index];
    if (!item) {
      return items;
    }
    const stored = lumpStoredPortion(input, input.grams ?? item.grams);
    const copy = items.slice();
    copy[index] = {
      ...item,
      name_snapshot: input.name,
      grams: stored.grams,
      protein: stored.eaten.protein,
      fat: stored.eaten.fat,
      carbs: stored.eaten.carbs,
      kcal: stored.eaten.kcal,
      per_100_snapshot: stored.per100,
    };
    return copy;
  });
}

function retainFoodPortion(
  previous: MealItem | undefined,
  next: MealItem,
): MealItem {
  if (
    previous == null ||
    previous.food_id == null ||
    previous.food_id !== next.food_id
  ) {
    return next;
  }
  if (
    next.default_portion_g !== undefined ||
    next.default_portion_label !== undefined
  ) {
    return next;
  }
  if (
    previous.default_portion_g === undefined &&
    previous.default_portion_label === undefined
  ) {
    return next;
  }
  return {
    ...next,
    default_portion_g: previous.default_portion_g ?? null,
    default_portion_label: previous.default_portion_label ?? null,
  };
}

/** Meals that do not hold `itemId` keep their object identity. */
function mapMealsWithItem(
  day: DayWithMeals,
  itemId: string,
  update: (items: MealItem[], index: number) => MealItem[],
): DayWithMeals {
  let changed = false;
  const meals = day.meals.map((meal) => {
    const index = meal.items.findIndex((item) => item.id === itemId);
    if (index < 0) {
      return meal;
    }
    const items = update(meal.items, index);
    if (items === meal.items) {
      return meal;
    }
    changed = true;
    return { ...meal, items };
  });
  return changed ? { ...day, meals } : day;
}

export function withMealItems(
  day: DayWithMeals,
  mealType: MealType,
  items: MealItem[],
): DayWithMeals {
  return {
    ...day,
    meals: day.meals.map((meal) =>
      meal.meal_type === mealType ? { ...meal, items } : meal,
    ),
  };
}

export function cloneItemsToMeal(
  items: MealItem[],
  mealId: string,
): MealItem[] {
  const now = new Date().toISOString();
  return items.map((item) => ({
    ...item,
    id: tempId("item"),
    meal_id: mealId,
    created_at: now,
    updated_at: now,
  }));
}

export function copyMealsFrom(
  target: DayWithMeals,
  source: DayWithMeals,
  mealType?: MealType,
): DayWithMeals {
  const sourceByType = new Map(
    source.meals.map((meal) => [meal.meal_type, meal] as const),
  );
  return {
    ...target,
    meals: target.meals.map((meal) => {
      if (mealType && meal.meal_type !== mealType) {
        return meal;
      }
      const from = sourceByType.get(meal.meal_type);
      if (!from) {
        return mealType ? meal : { ...meal, items: [] };
      }
      return { ...meal, items: cloneItemsToMeal(from.items, meal.id) };
    }),
  };
}

export function placeholderDay(
  date: string,
  dayType: DayType,
  targets = defaultMacroGoals(dayType),
): DayWithMeals {
  const now = new Date().toISOString();
  const dayId = tempId("day");
  return {
    id: dayId,
    user_id: "",
    date,
    is_training_day: dayType === "training",
    target_protein: targets.protein,
    target_fat: targets.fat,
    target_carbs: targets.carbs,
    target_kcal: targets.kcal,
    body_weight: null,
    waist_cm: null,
    notes: null,
    caught_up: false,
    created_at: now,
    updated_at: now,
    meals: MEAL_DISPLAY_ORDER.map((mealType) => ({
      id: tempId("meal"),
      user_id: "",
      day_id: dayId,
      meal_type: mealType,
      sort_order: getMealOrder(mealType),
      created_at: now,
      items: [],
    })),
  };
}

export function withCopiedDayTargets(
  created: DayWithMeals,
  source: DayWithMeals,
): DayWithMeals {
  return {
    ...created,
    is_training_day: source.is_training_day,
    target_protein: source.target_protein,
    target_fat: source.target_fat,
    target_carbs: source.target_carbs,
    target_kcal: source.target_kcal,
    notes: source.notes,
  };
}

export function dayCreateClientIds(day: DayWithMeals): string[] {
  return [
    day.id,
    ...day.meals.map((meal) => meal.id),
    ...day.meals.flatMap((meal) => meal.items.map((item) => item.id)),
  ];
}

export function mergeCreatedDay(
  local: DayWithMeals,
  server: DayWithMeals,
  createdIds: ReadonlySet<string>,
): DayWithMeals {
  return {
    ...server,
    meals: server.meals.map((serverMeal) => {
      const localMeal = local.meals.find(
        (meal) => meal.meal_type === serverMeal.meal_type,
      );
      if (!localMeal) {
        return serverMeal;
      }
      const extras = localMeal.items.filter((item) => !createdIds.has(item.id));
      if (extras.length === 0) {
        return serverMeal;
      }
      return {
        ...serverMeal,
        items: [
          ...serverMeal.items,
          ...extras.map((item) => ({ ...item, meal_id: serverMeal.id })),
        ],
      };
    }),
  };
}

export function zipClientIds(
  clientIds: string[],
  serverIds: string[],
): Map<string, string> {
  const map = new Map<string, string>();
  const length = Math.min(clientIds.length, serverIds.length);
  for (let index = 0; index < length; index += 1) {
    const from = clientIds[index];
    const to = serverIds[index];
    if (from && to && from !== to) {
      map.set(from, to);
    }
  }
  return map;
}

export function dayFromTemplate(
  date: string,
  dayType: DayType,
  template: MealTemplateDetail | null,
  targets = defaultMacroGoals(dayType),
): DayWithMeals {
  const day = placeholderDay(date, dayType, targets);
  if (!template) {
    return day;
  }
  return replaceItemsFromTemplate(day, template);
}

export function replaceItemsFromTemplate(
  day: DayWithMeals,
  template: MealTemplateDetail,
): DayWithMeals {
  return {
    ...day,
    meals: day.meals.map((meal) => ({
      ...meal,
      items: template.items
        .filter((item) => item.meal_type === meal.meal_type && item.grams > 0)
        .map((item) =>
          mealItemFromFood({
            mealId: meal.id,
            food: item.food,
            grams: item.grams,
          }),
        ),
    })),
  };
}

export function bumpOrAddFood(
  day: DayWithMeals,
  mealType: MealType,
  food: Pick<
    Food,
    | "id"
    | "name"
    | "protein_per_100"
    | "fat_per_100"
    | "carbs_per_100"
    | "kcal_per_100"
  >,
  grams: number,
): DayWithMeals {
  const meal = day.meals.find((entry) => entry.meal_type === mealType);
  if (!meal) {
    return day;
  }
  const existing = meal.items.find((item) => item.food_id === food.id);
  if (existing) {
    return withUpdatedItemGrams(day, existing.id, existing.grams + grams);
  }
  return withAddedItem(
    day,
    meal.id,
    mealItemFromFood({ mealId: meal.id, food, grams }),
  );
}
