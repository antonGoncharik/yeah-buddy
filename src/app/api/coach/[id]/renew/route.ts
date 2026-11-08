import { CoachNotFoundError, isCoachGrantId } from "@/entities/coach";
import { renewCoachGrant } from "@/features/coach/index.server";

import { failRoute, jsonOk, whenError } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export const POST = sessionRoute(
  async (session, _request, context: RouteContext) => {
    const { id } = await context.params;
    if (!isCoachGrantId(id)) {
      return failRoute(new CoachNotFoundError(), [
        whenError(CoachNotFoundError, 404),
      ]);
    }

    try {
      const grant = await renewCoachGrant(session.userId, id);
      return jsonOk({ grant });
    } catch (error) {
      return failRoute(error, [whenError(CoachNotFoundError, 404)]);
    }
  },
);
