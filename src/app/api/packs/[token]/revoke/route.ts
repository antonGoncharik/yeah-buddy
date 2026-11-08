import { PackNotFoundError, revokePack } from "@/features/share/index.server";

import { failRoute, jsonOk, whenError } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

type RouteContext = {
  params: Promise<{ token: string }>;
};

export const POST = sessionRoute(
  async (session, _request, context: RouteContext) => {
    const { token } = await context.params;

    try {
      await revokePack(session.userId, token);
      return jsonOk({ ok: true });
    } catch (error) {
      return failRoute(error, [whenError(PackNotFoundError, 404)]);
    }
  },
);
