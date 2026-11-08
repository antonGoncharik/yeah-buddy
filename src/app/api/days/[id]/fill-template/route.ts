import {
  fillDayRemaining,
  PastDayLockedError,
} from "@/entities/day/index.server";

import { failRoute, jsonOk, whenError, whenMessage } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export const POST = sessionRoute(
  async (session, _request, context: RouteContext) => {
    const { id } = await context.params;

    try {
      const day = await fillDayRemaining(session.userId, id);
      return jsonOk({ day });
    } catch (error) {
      return failRoute(error, [
        whenError(PastDayLockedError, 409),
        whenMessage("Day not found", 404, "День не найден."),
      ]);
    }
  },
);
