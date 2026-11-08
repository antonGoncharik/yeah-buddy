import {
  FeaturedProgramNotFoundError,
  loadFeaturedProgramDetail,
} from "@/features/share/index.server";

import { failRoute, jsonOk, whenError } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export const GET = sessionRoute(
  async (session, _request, context: RouteContext) => {
    const { id } = await context.params;

    try {
      const program = await loadFeaturedProgramDetail(session.userId, id);
      return jsonOk({ program });
    } catch (error) {
      return failRoute(error, [whenError(FeaturedProgramNotFoundError, 404)]);
    }
  },
);
