import {
  getPackDetail,
  PackNotFoundError,
} from "@/features/share/index.server";

import { failRoute, jsonOk, whenError } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

type RouteContext = {
  params: Promise<{ token: string }>;
};

export const GET = sessionRoute(
  async (session, _request, context: RouteContext) => {
    const { token } = await context.params;

    try {
      const pack = await getPackDetail(session.userId, token);
      return jsonOk({ pack });
    } catch (error) {
      return failRoute(error, [whenError(PackNotFoundError, 404)]);
    }
  },
);
