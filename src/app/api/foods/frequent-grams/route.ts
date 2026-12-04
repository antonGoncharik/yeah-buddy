import { getUserCalendarToday } from "@/entities/day/index.server";
import { listUserFrequentGrams } from "@/entities/food/index.server";
import { failRoute, jsonOk } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

export const GET = sessionRoute(async (session) => {
  try {
    const today = await getUserCalendarToday(session.userId);
    const grams = await listUserFrequentGrams(session.userId, today);
    return jsonOk({ grams });
  } catch (error) {
    return failRoute(error);
  }
});
