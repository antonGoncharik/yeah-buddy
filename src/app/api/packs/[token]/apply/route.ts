import {
  NamedMealEmptyError,
  NamedMealLimitError,
} from "@/entities/food/index.server";

import { trackEvent } from "@/entities/growth/analytics/index.server";

import {
  applyPack,
  PackEmptyError,
  PackLimitError,
  PackNotFoundError,
} from "@/features/share/index.server";

import { failRoute, jsonOk, rateLimitUser, whenError } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

type RouteContext = {
  params: Promise<{ token: string }>;
};

export const POST = sessionRoute(
  async (session, _request, context: RouteContext) => {
    const limited = rateLimitUser(session.userId, "pack_apply", 10, 60_000);
    if (limited) {
      return limited;
    }

    const { token } = await context.params;

    try {
      const pack = await applyPack(session.userId, token);
      await trackEvent(session.userId, "pack_apply", { kind: pack.kind });
      return jsonOk({ pack });
    } catch (error) {
      return failRoute(error, [
        whenError(PackNotFoundError, 404),
        whenError(PackEmptyError, 400),
        whenError(PackLimitError, 400),
        whenError(NamedMealEmptyError, 400),
        whenError(NamedMealLimitError, 400),
      ]);
    }
  },
);
