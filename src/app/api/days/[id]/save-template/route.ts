import {
  DayTemplateEmptyError,
  saveDayAsMealTemplate,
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
      const result = await saveDayAsMealTemplate(session.userId, id);
      return jsonOk(result);
    } catch (error) {
      return failRoute(error, [
        whenError(DayTemplateEmptyError, 400),
        whenMessage("Day not found", 404, "День не найден."),
      ]);
    }
  },
);
