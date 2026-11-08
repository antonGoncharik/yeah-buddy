import { listWeek } from "@/entities/day/index.server";

import { jsonOk } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

export const GET = sessionRoute(async (session) => {
  return jsonOk(await listWeek(session.userId));
});
