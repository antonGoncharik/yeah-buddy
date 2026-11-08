import { z } from "zod";

import {
  calcKcalFromMacros,
  calcMacrosFromPer100,
  type Macros,
  roundMacros,
} from "@/entities/nutrition/@x/day";

export const LUMP_PORTION_G = 100;
export const LUMP_NAME_MAX = 80;
export const LUMP_MACRO_MAX = 500;
export const LUMP_KCAL_MAX = 5000;

export const lumpMealItemSchema = z
  .object({
    name: z.string().trim().min(1).max(LUMP_NAME_MAX),
    protein: z.number().finite().min(0).max(LUMP_MACRO_MAX),
    fat: z.number().finite().min(0).max(LUMP_MACRO_MAX),
    carbs: z.number().finite().min(0).max(LUMP_MACRO_MAX),
    kcal: z.number().finite().min(0).max(LUMP_KCAL_MAX).optional(),
    grams: z.number().finite().positive().max(5000).optional(),
  })
  .refine(
    (value) =>
      value.protein + value.fat + value.carbs > 0 || (value.kcal ?? 0) > 0,
  );

export type LumpMealItemInput = z.infer<typeof lumpMealItemSchema>;

export function isLumpMealItem(item: { food_id: string | null }): boolean {
  return item.food_id == null;
}

/** Totals are for `grams`. Stored per-100 so the diary can show the real portion. */
export function lumpStoredPortion(
  input: Pick<LumpMealItemInput, "protein" | "fat" | "carbs" | "kcal">,
  grams?: number,
): { grams: number; per100: Macros; eaten: Macros } {
  const totals = macrosFromLump(input);
  const portion =
    grams != null && Number.isFinite(grams) && grams > 0
      ? grams
      : LUMP_PORTION_G;
  if (portion === LUMP_PORTION_G) {
    return { grams: portion, per100: totals, eaten: totals };
  }

  const per100 = roundMacros({
    protein: (totals.protein * 100) / portion,
    fat: (totals.fat * 100) / portion,
    carbs: (totals.carbs * 100) / portion,
    kcal: (totals.kcal * 100) / portion,
  });
  return {
    grams: portion,
    per100,
    eaten: roundMacros(calcMacrosFromPer100(per100, portion)),
  };
}

export function classifyMealItemPatch(data: object): "move" | "grams" | "lump" {
  if ("mealId" in data) {
    return "move";
  }
  if ("name" in data) {
    return "lump";
  }
  return "grams";
}

export function macrosFromLump(
  input: Pick<LumpMealItemInput, "protein" | "fat" | "carbs" | "kcal">,
): Macros {
  const fromMacros = calcKcalFromMacros(input.protein, input.fat, input.carbs);
  return roundMacros({
    protein: input.protein,
    fat: input.fat,
    carbs: input.carbs,
    kcal: fromMacros > 0 ? fromMacros : Math.max(0, input.kcal ?? 0),
  });
}

export function lumpHref(base: string, name: string): string {
  const trimmed = name.trim();
  if (trimmed === "") {
    return base;
  }

  const join = base.includes("?") ? "&" : "?";
  return `${base}${join}name=${encodeURIComponent(trimmed)}`;
}
