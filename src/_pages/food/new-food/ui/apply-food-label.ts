import { type FoodLabelResult, formatLabelMacro } from "@/entities/ai";
import type { FoodFormState } from "@/entities/food";

/** Fill an empty new-product form from a package label. A typed name stays. */
export function applyFoodLabel(
  current: FoodFormState,
  label: FoodLabelResult,
): FoodFormState {
  return {
    ...current,
    name: current.name.trim() === "" && label.name ? label.name : current.name,
    protein_per_100: formatLabelMacro(label.protein_per_100),
    fat_per_100: formatLabelMacro(label.fat_per_100),
    carbs_per_100: formatLabelMacro(label.carbs_per_100),
    state: label.state ?? current.state,
    default_portion_g:
      label.portion_g != null
        ? String(label.portion_g)
        : current.default_portion_g,
    default_portion_label:
      label.portion_g != null ? "" : current.default_portion_label,
  };
}
