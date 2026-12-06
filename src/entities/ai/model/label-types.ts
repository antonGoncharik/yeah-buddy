import type { FoodState } from "@/entities/nutrition/@x/ai";

export interface FoodLabelDraft {
  name: string | null;
  protein_per_100: number;
  fat_per_100: number;
  carbs_per_100: number;
  kcal_per_100: number | null;
  state: FoodState | null;
  portion_g: number | null;
}

export interface FoodLabelResult extends FoodLabelDraft {
  remaining: number | null;
}
