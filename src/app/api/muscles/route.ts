import {
  getMuscleSnapshot,
  parseMuscleHorizonDays,
} from "@/entities/workout/index.server";

import { failRoute, jsonOk } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

export const GET = sessionRoute(async (session, request) => {
  const days = parseMuscleHorizonDays(request.nextUrl.searchParams.get("days"));

  try {
    const snapshot = await getMuscleSnapshot(session.userId, days, {
      calendarWeek: request.nextUrl.searchParams.get("week") === "calendar",
    });
    return jsonOk(snapshot);
  } catch (error) {
    return failRoute(error);
  }
});
