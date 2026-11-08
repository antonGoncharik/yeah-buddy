import { z } from "zod";
import { isIsoDate } from "@/entities/day";
import {
  copyMealFromDate,
  mealCopyFailures,
  SourceDayMissingError,
  SourceMealEmptyError,
  YesterdayMealEmptyError,
  YesterdayMissingError,
} from "@/entities/day/index.server";

import { failRoute, jsonOk, parseJsonSchema, whenError } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

type RouteContext = {
  params: Promise<{ mealId: string }>;
};

const bodySchema = z.object({
  sourceDate: z.string(),
  replace: z.boolean().optional(),
});

export const POST = sessionRoute(
  async (session, request, context: RouteContext) => {
    const { mealId } = await context.params;

    const parsed = await parseJsonSchema(request, bodySchema, (data) =>
      isIsoDate(data.sourceDate),
    );
    if (!parsed.ok) {
      return parsed.response;
    }

    try {
      const day = await copyMealFromDate(
        session.userId,
        mealId,
        parsed.data.sourceDate,
        parsed.data.replace ?? false,
      );
      return jsonOk({ day });
    } catch (error) {
      return failRoute(
        error,
        mealCopyFailures([
          whenError(YesterdayMissingError, 404),
          whenError(SourceDayMissingError, 404),
          whenError(YesterdayMealEmptyError, 404),
          whenError(SourceMealEmptyError, 404),
        ]),
      );
    }
  },
);
