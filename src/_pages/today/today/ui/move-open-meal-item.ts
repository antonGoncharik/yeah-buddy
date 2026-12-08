import type { MealItem } from "@/entities/nutrition";
import { haptic } from "@/shared/lib/telegram";
import { moveMealItemToMeal } from "@/widgets/day";

/** Move a sheet's item, then clear the saving flag on both success and failure. */
export async function moveOpenMealItem({
  date,
  item,
  mealId,
  setSaving,
  setError,
  onClose,
}: {
  date: string;
  item: MealItem;
  mealId: string;
  setSaving: (saving: boolean) => void;
  setError: (error: string | null) => void;
  onClose: () => void;
}): Promise<void> {
  setSaving(true);
  setError(null);
  try {
    await moveMealItemToMeal({ date, item, mealId });
    haptic("commit");
    onClose();
  } catch (caught) {
    setError(caught instanceof Error ? caught.message : "Не перенеслось.");
  } finally {
    setSaving(false);
  }
}
