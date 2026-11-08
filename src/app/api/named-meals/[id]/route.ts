import { deleteNamedMeal } from "@/entities/food/index.server";

import { failRoute, jsonError, jsonOk, whenMessage } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

import { NOT_FOUND } from "@/shared/lib/core";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export const DELETE = sessionRoute(
  async (session, _request, context: RouteContext) => {
    const { id } = await context.params;

    try {
      const deleted = await deleteNamedMeal(session.userId, id);
      if (!deleted) {
        return jsonError(NOT_FOUND, 404);
      }
      return jsonOk({ ok: true });
    } catch (error) {
      return failRoute(error, [whenMessage("Meal not found", 404, NOT_FOUND)]);
    }
  },
);
