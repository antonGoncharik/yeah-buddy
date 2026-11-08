import { listDayHistory } from "@/entities/day/index.server";

import { failRoute, jsonOk, readHistoryQuery } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

export const GET = sessionRoute(async (session, request) => {
  const query = readHistoryQuery(request);
  if (!query.ok) {
    return query.response;
  }

  try {
    const page = await listDayHistory(session.userId, {
      before: query.before,
      limit: query.limit,
    });
    return jsonOk(page);
  } catch (error) {
    return failRoute(error);
  }
});
