import { recordFunnelEvent } from "@/entities/funnel/@x/growth/analytics/index.server";

import type { FoodLogMethod } from "./food-log";
import { trackEvent } from "./track";

export async function logFoodWrite(
  userId: string,
  method: FoodLogMethod,
): Promise<void> {
  await recordFunnelEvent(userId, "first_food");
  await trackEvent(userId, "food_logged", { method });
}
