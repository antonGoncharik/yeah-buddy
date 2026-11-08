import {
  deleteTemplateItem,
  FoodNotFoundError,
  getTemplateItem,
  MealTemplateItemNotFoundError,
  templateItemGramsSchema,
  updateTemplateItemGrams,
} from "@/entities/food/index.server";

import { failRoute, jsonError, jsonOk, parseJsonSchema } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

import { NOT_FOUND } from "@/shared/lib/core";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export const GET = sessionRoute(
  async (session, _request, context: RouteContext) => {
    const { id } = await context.params;

    try {
      const item = await getTemplateItem(session.userId, id);
      if (!item) {
        return jsonError(NOT_FOUND, 404);
      }

      return jsonOk({ item });
    } catch (error) {
      return failRoute(error, [
        (err) =>
          err instanceof FoodNotFoundError ? jsonError(NOT_FOUND, 404) : null,
      ]);
    }
  },
);

export const PATCH = sessionRoute(
  async (session, request, context: RouteContext) => {
    const { id } = await context.params;

    const parsed = await parseJsonSchema(request, templateItemGramsSchema);
    if (!parsed.ok) {
      return parsed.response;
    }

    try {
      const item = await updateTemplateItemGrams(
        session.userId,
        id,
        parsed.data.grams,
      );
      return jsonOk({ item });
    } catch (error) {
      return failRoute(error, [
        (err) =>
          err instanceof MealTemplateItemNotFoundError ||
          err instanceof FoodNotFoundError
            ? jsonError(NOT_FOUND, 404)
            : null,
      ]);
    }
  },
);

export const DELETE = sessionRoute(
  async (session, _request, context: RouteContext) => {
    const { id } = await context.params;

    try {
      const deleted = await deleteTemplateItem(session.userId, id);
      if (!deleted) {
        return jsonError(NOT_FOUND, 404);
      }

      return jsonOk({ ok: true });
    } catch (error) {
      return failRoute(error);
    }
  },
);
