import { z } from "zod";
import {
  copyMealFromYesterday,
  mealCopyFailures,
  YesterdayMealEmptyError,
  YesterdayMissingError,
} from "@/entities/day/index.server";

import { failRoute, jsonOk, parseJsonSchema, whenError } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

type RouteContext = {
  params: Promise<{ mealId: string }>;
};

const bodySchema = z.object({
  replace: z.boolean().optional(),
});

export const POST = sessionRoute(
  async (session, request, context: RouteContext) => {
    const { mealId } = await context.params;

    const parsed = await parseJsonSchema(request, bodySchema);
    if (!parsed.ok) {
      return parsed.response;
    }

    try {
      const day = await copyMealFromYesterday(
        session.userId,
        mealId,
        parsed.data.replace ?? false,
      );
      return jsonOk({ day });
    } catch (error) {
      return failRoute(
        error,
        mealCopyFailures([
          whenError(YesterdayMissingError, 404),
          whenError(YesterdayMealEmptyError, 404),
        ]),
      );
    }
  },
);
