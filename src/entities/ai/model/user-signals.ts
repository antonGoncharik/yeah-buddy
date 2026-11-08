import { getUserCalendarToday } from "@/entities/day/@x/ai/index.server";

import { buildReviewBrief } from "./brief";
import { loadReviewSource } from "./load-review-source";
import type { ReviewRange } from "./range";
import {
  dayInsightFromBrief,
  templateInsightsFromBrief,
} from "./template-insights";
import type { ReviewBrief } from "./types";

export type UserSignals = {
  range: ReviewRange;
  today: string;
  brief: ReviewBrief;
  templateInsights: string[];
  dayInsight: string | null;
};

export async function buildUserSignals(
  userId: string,
  range: ReviewRange,
  today?: string,
): Promise<UserSignals> {
  const resolvedToday = today ?? (await getUserCalendarToday(userId));
  const source = await loadReviewSource(userId, range, resolvedToday);
  const brief = buildReviewBrief(source);
  const templateInsights = templateInsightsFromBrief(brief);
  return {
    range,
    today: resolvedToday,
    brief,
    templateInsights,
    dayInsight: dayInsightFromBrief(brief),
  };
}
