import { reviewMealTemplatesWithModel } from "@/entities/ai/index.server";
import { runTrackedAi } from "@/features/ai/index.server";
import { rateLimitUser } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export const POST = sessionRoute(async (session) => {
  const limited = rateLimitUser(session.userId, "meal-template", 8, 60_000);
  if (limited) {
    return limited;
  }

  return runTrackedAi(session.userId, "assistant", () =>
    reviewMealTemplatesWithModel(session.userId),
  );
});
