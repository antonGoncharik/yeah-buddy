import { ensureMealTemplate } from "@/entities/food/index.server";

import { isDayType } from "@/entities/nutrition";
import { failRoute, jsonError, jsonOk } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

import { CHECK_FIELDS } from "@/shared/lib/core";

type RouteContext = {
  params: Promise<{ dayType: string }>;
};

export const GET = sessionRoute(
  async (session, _request, context: RouteContext) => {
    const { dayType } = await context.params;
    if (!isDayType(dayType)) {
      return jsonError(CHECK_FIELDS, 400);
    }

    try {
      const template = await ensureMealTemplate(session.userId, dayType);
      return jsonOk({ template });
    } catch (error) {
      return failRoute(error);
    }
  },
);
