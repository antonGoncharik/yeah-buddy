import { readPlateImagePart } from "@/entities/ai";
import { analyzePlate } from "@/entities/ai/index.server";
import {
  loadRankedPlateCatalog,
  runTrackedAi,
} from "@/features/ai/index.server";
import { jsonError, rateLimitUser } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 90;

export const POST = sessionRoute(async (session, request) => {
  const limited = rateLimitUser(session.userId, "ai", 5, 60_000);
  if (limited) {
    return limited;
  }

  const image = await readPlateImagePart(request);
  if (!image.ok) {
    return jsonError(image.error, 400);
  }

  return runTrackedAi(session.userId, "plate", async () => {
    const { allRefs, catalog } = await loadRankedPlateCatalog(session.userId);
    return analyzePlate(session.userId, catalog, image, allRefs);
  });
});
