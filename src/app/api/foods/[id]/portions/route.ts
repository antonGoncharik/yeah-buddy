import { getUserCalendarToday } from "@/entities/day/index.server";

import { listPortionChips } from "@/entities/food/index.server";

import { failRoute, jsonError, jsonOk } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export const GET = sessionRoute(
  async (session, _request, context: RouteContext) => {
    const { id } = await context.params;
    try {
      const today = await getUserCalendarToday(session.userId);
      const chips = await listPortionChips(session.userId, id, today);
      if (!chips) {
        return jsonError("Продукт не найден.", 404);
      }
      return jsonOk({ chips });
    } catch (error) {
      return failRoute(error);
    }
  },
);
