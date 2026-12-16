import { parseFoodLabelResult } from "./label-parse";
import type { FoodLabelResult } from "./label-types";

const PENDING_FOOD_LABEL_KEY = "yb.foodLabel";

function storage(): Storage | null {
  if (typeof sessionStorage === "undefined") {
    return null;
  }
  return sessionStorage;
}

/** Keep a scanned label until the new-product form reads it. */
export function stashPendingFoodLabel(result: FoodLabelResult): void {
  const store = storage();
  if (!store) {
    return;
  }
  try {
    store.setItem(PENDING_FOOD_LABEL_KEY, JSON.stringify(result));
  } catch {
    // sessionStorage can be blocked in a rare WebView. The form stays empty.
  }
}

export function peekPendingFoodLabel(): FoodLabelResult | null {
  const store = storage();
  if (!store) {
    return null;
  }
  const raw = store.getItem(PENDING_FOOD_LABEL_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed = parseFoodLabelResult(JSON.parse(raw));
    if (!parsed) {
      store.removeItem(PENDING_FOOD_LABEL_KEY);
    }
    return parsed;
  } catch {
    store.removeItem(PENDING_FOOD_LABEL_KEY);
    return null;
  }
}

export function clearPendingFoodLabel(): void {
  const store = storage();
  if (!store) {
    return;
  }
  store.removeItem(PENDING_FOOD_LABEL_KEY);
}
