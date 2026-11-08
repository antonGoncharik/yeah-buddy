import { getStrengthProgress } from "@/entities/workout/index.server";

import { jsonOk } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

export const GET = sessionRoute(async (session) => {
  const progress = await getStrengthProgress(session.userId);
  return jsonOk(progress);
});
