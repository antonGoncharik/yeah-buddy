import { loadBodyCompare } from "@/entities/body/index.server";

import { isIsoDate } from "@/entities/day";
import { failRoute, jsonError, jsonOk } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

import { CHECK_FIELDS } from "@/shared/lib/core";

export const GET = sessionRoute(async (session, request) => {
  const params = new URL(request.url).searchParams;
  const thenDate = params.get("then") ?? "";
  const nowDate = params.get("now") ?? "";
  if (!isIsoDate(thenDate) || !isIsoDate(nowDate) || thenDate > nowDate) {
    return jsonError(CHECK_FIELDS, 400);
  }

  try {
    const caption = await loadBodyCompare(session.userId, thenDate, nowDate);
    return jsonOk({ caption });
  } catch (error) {
    return failRoute(error);
  }
});
