import { mealCopyFailures } from "@/entities/day/index.server";

import { namedMealApplySchema } from "@/entities/food";
import {
  applyNamedMeal,
  NamedMealNotFoundError,
} from "@/entities/food/index.server";

import { failRoute, jsonOk, parseJsonSchema, whenError } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

type RouteContext = {
  params: Promise<{ mealId: string }>;
};

export const POST = sessionRoute(
  async (session, request, context: RouteContext) => {
    const { mealId } = await context.params;
    const parsed = await parseJsonSchema(request, namedMealApplySchema);
    if (!parsed.ok) {
      return parsed.response;
    }

    try {
      const day = await applyNamedMeal(
        session.userId,
        mealId,
        parsed.data.namedMealId,
        parsed.data.replace ?? false,
      );
      return jsonOk({ day });
    } catch (error) {
      return failRoute(
        error,
        mealCopyFailures([whenError(NamedMealNotFoundError, 404)]),
      );
    }
  },
);
