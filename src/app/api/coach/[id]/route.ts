import { CoachNotFoundError, isCoachGrantId } from "@/entities/coach";
import {
  loadCoachBoard,
  revokeCoachGrant,
} from "@/features/coach/index.server";
import { jsonOk } from "@/shared/api";
import { idResourceRoute } from "@/shared/api/index.server";

export const GET = idResourceRoute(
  isCoachGrantId,
  CoachNotFoundError,
  async (userId, id) => jsonOk({ board: await loadCoachBoard(userId, id) }),
);

export const DELETE = idResourceRoute(
  isCoachGrantId,
  CoachNotFoundError,
  async (userId, id) => {
    await revokeCoachGrant(userId, id);
    return jsonOk({ ok: true });
  },
);
