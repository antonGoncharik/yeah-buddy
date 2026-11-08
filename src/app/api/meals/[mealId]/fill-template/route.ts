import {
  fillMealRemaining,
  PastDayLockedError,
} from "@/entities/day/index.server";

import { failRoute, jsonOk, whenError, whenMessage } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

type RouteContext = {
  params: Promise<{ mealId: string }>;
};

export const POST = sessionRoute(
  async (session, _request, context: RouteContext) => {
    const { mealId } = await context.params;

    try {
      const day = await fillMealRemaining(session.userId, mealId);
      return jsonOk({ day });
    } catch (error) {
      return failRoute(error, [
        whenError(PastDayLockedError, 409),
        whenMessage("Meal not found", 404, "Приём пищи не найден."),
      ]);
    }
  },
);
