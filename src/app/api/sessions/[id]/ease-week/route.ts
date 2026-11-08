import {
  applyEaseWeek,
  EaseWeekError,
  StartingMaxLockedError,
} from "@/entities/workout/index.server";

import { failRoute, jsonOk, whenError } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export const POST = sessionRoute(
  async (session, _request, context: RouteContext) => {
    const { id } = await context.params;

    try {
      const kind = await applyEaseWeek(session.userId, id);
      return jsonOk({ ease_week: kind });
    } catch (error) {
      return failRoute(error, [
        whenError(EaseWeekError, 409),
        whenError(StartingMaxLockedError, 409),
      ]);
    }
  },
);
