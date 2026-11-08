import { isReviewRange, type ReviewRange } from "@/entities/ai";
import { buildUserSignals } from "@/entities/ai/index.server";

import { jsonOk } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

export const GET = sessionRoute(async (session, request) => {
  const params = new URL(request.url).searchParams;
  const rangeRaw = Number(params.get("range") ?? "14");
  const range: ReviewRange = isReviewRange(rangeRaw) ? rangeRaw : 14;
  const signals = await buildUserSignals(session.userId, range);
  return jsonOk({
    dayInsight: signals.dayInsight,
    templateInsights: signals.templateInsights,
    coverage: signals.brief.coverage,
  });
});
