import { CoachNotFoundError, isCoachGrantId } from "@/entities/coach";
import {
  loadCoachBoard,
  revokeCoachGrant,
} from "@/features/coach/index.server";

import { failRoute, jsonOk, whenError } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export const GET = sessionRoute(
  async (session, _request, context: RouteContext) => {
    const { id } = await context.params;
    if (!isCoachGrantId(id)) {
      return failRoute(new CoachNotFoundError(), [
        whenError(CoachNotFoundError, 404),
      ]);
    }

    try {
      const board = await loadCoachBoard(session.userId, id);
      return jsonOk({ board });
    } catch (error) {
      return failRoute(error, [whenError(CoachNotFoundError, 404)]);
    }
  },
);

export const DELETE = sessionRoute(
  async (session, _request, context: RouteContext) => {
    const { id } = await context.params;
    if (!isCoachGrantId(id)) {
      return failRoute(new CoachNotFoundError(), [
        whenError(CoachNotFoundError, 404),
      ]);
    }

    try {
      await revokeCoachGrant(session.userId, id);
      return jsonOk({ ok: true });
    } catch (error) {
      return failRoute(error, [whenError(CoachNotFoundError, 404)]);
    }
  },
);
