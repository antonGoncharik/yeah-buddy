import { BuddyNotFoundError, isBuddyGrantId } from "@/entities/buddy";
import {
  loadBuddyBoard,
  revokeBuddyGrant,
} from "@/features/buddy/index.server";
import { jsonOk } from "@/shared/api";
import { idResourceRoute } from "@/shared/api/index.server";

export const GET = idResourceRoute(
  isBuddyGrantId,
  BuddyNotFoundError,
  async (userId, id) => jsonOk({ board: await loadBuddyBoard(userId, id) }),
);

export const DELETE = idResourceRoute(
  isBuddyGrantId,
  BuddyNotFoundError,
  async (userId, id) => {
    await revokeBuddyGrant(userId, id);
    return jsonOk({ ok: true });
  },
);
