import { CoachNotFoundError, isCoachGrantId } from "@/entities/coach";
import { renewCoachGrant } from "@/features/coach/index.server";
import { jsonOk } from "@/shared/api";
import { idResourceRoute } from "@/shared/api/index.server";

export const POST = idResourceRoute(
  isCoachGrantId,
  CoachNotFoundError,
  async (userId, id) => jsonOk({ grant: await renewCoachGrant(userId, id) }),
);
