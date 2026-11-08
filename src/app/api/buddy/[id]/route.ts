import { BuddyNotFoundError, isBuddyGrantId } from "@/entities/buddy";
import {
  loadBuddyBoard,
  revokeBuddyGrant,
} from "@/features/buddy/index.server";

import { failRoute, jsonOk, whenError } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export const GET = sessionRoute(
  async (session, _request, context: RouteContext) => {
    const { id } = await context.params;
    if (!isBuddyGrantId(id)) {
      return failRoute(new BuddyNotFoundError(), [
        whenError(BuddyNotFoundError, 404),
      ]);
    }

    try {
      const board = await loadBuddyBoard(session.userId, id);
      return jsonOk({ board });
    } catch (error) {
      return failRoute(error, [whenError(BuddyNotFoundError, 404)]);
    }
  },
);

export const DELETE = sessionRoute(
  async (session, _request, context: RouteContext) => {
    const { id } = await context.params;
    if (!isBuddyGrantId(id)) {
      return failRoute(new BuddyNotFoundError(), [
        whenError(BuddyNotFoundError, 404),
      ]);
    }

    try {
      await revokeBuddyGrant(session.userId, id);
      return jsonOk({ ok: true });
    } catch (error) {
      return failRoute(error, [whenError(BuddyNotFoundError, 404)]);
    }
  },
);
