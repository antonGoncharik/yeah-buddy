import { ReviewError, readPlateImagePart, reviewStatus } from "@/entities/ai";
import { analyzeFoodLabel } from "@/entities/ai/index.server";
import { trackAiRequest } from "@/entities/growth/analytics/index.server";
import { failRoute, jsonError, jsonOk, rateLimitUser } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export const POST = sessionRoute(async (session, request) => {
  const limited = rateLimitUser(session.userId, "ai", 5, 60_000);
  if (limited) {
    return limited;
  }

  const image = await readPlateImagePart(request);
  if (!image.ok) {
    return jsonError(image.error, 400);
  }

  try {
    const result = await analyzeFoodLabel(session.userId, image);
    await trackAiRequest(session.userId, "plate", true);
    return jsonOk(result);
  } catch (error) {
    const outcome =
      error instanceof ReviewError && error.code === "EMPTY"
        ? "empty"
        : "error";
    await trackAiRequest(session.userId, "plate", false, outcome);
    return failRoute(error, [
      (err) =>
        err instanceof ReviewError
          ? jsonError(
              err.message,
              reviewStatus(err.code),
              err.code === "QUOTA" ? { remaining: 0 } : undefined,
            )
          : null,
    ]);
  }
});
