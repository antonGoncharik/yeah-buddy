import { AI_MEAL_PARSE_EMPTY_REFUND } from "@/shared/lib/core";
import { ReviewError } from "./errors";
import type { PlateModelItem } from "./plate-types";

export function requireMealParseItems<T>(
  raw: PlateModelItem[] | null,
  items: T[],
  failedMessage: string,
): T[] {
  if (!raw) {
    throw new ReviewError("GEMINI", failedMessage);
  }
  if (raw.length === 0 || items.length === 0) {
    throw new ReviewError("EMPTY", AI_MEAL_PARSE_EMPTY_REFUND);
  }
  return items;
}
