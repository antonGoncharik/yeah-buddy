import { z } from "zod";
import { recordFunnelEvent } from "@/entities/funnel/index.server";

import { trackEvent } from "@/entities/growth/analytics/index.server";

import { isSharePackKind } from "@/entities/share";
import {
  listOwnedPacks,
  PackEmptyError,
  PackLimitError,
  publishLivePack,
  publishMealPack,
} from "@/features/share/index.server";

import {
  failRoute,
  jsonError,
  jsonOk,
  parseJsonSchema,
  whenError,
} from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

import { CHECK_FIELDS } from "@/shared/lib/core";

const bodySchema = z.object({
  kind: z.string(),
  title: z.string().trim().max(60).optional(),
  mealId: z.string().trim().min(1).optional(),
  namedMealId: z.string().trim().min(1).optional(),
});

function isPublishBody(data: z.infer<typeof bodySchema>): boolean {
  if (!isSharePackKind(data.kind)) {
    return false;
  }
  if (data.kind !== "meal") {
    return true;
  }
  return Boolean(data.mealId) !== Boolean(data.namedMealId);
}

export const GET = sessionRoute(async (session) => {
  const packs = await listOwnedPacks(session.userId);
  return jsonOk({ packs });
});

export const POST = sessionRoute(async (session, request) => {
  const parsed = await parseJsonSchema(request, bodySchema, isPublishBody);
  if (!parsed.ok) {
    return parsed.response;
  }

  if (!isSharePackKind(parsed.data.kind)) {
    return jsonError(CHECK_FIELDS, 400);
  }

  try {
    const pack =
      parsed.data.kind === "meal"
        ? await publishMealPack(
            session.userId,
            {
              mealId: parsed.data.mealId,
              namedMealId: parsed.data.namedMealId,
            },
            parsed.data.title,
          )
        : await publishLivePack(
            session.userId,
            parsed.data.kind,
            parsed.data.title,
          );
    await recordFunnelEvent(session.userId, "share");
    await trackEvent(session.userId, "share_publish", {
      kind: parsed.data.kind,
    });
    return jsonOk({ pack });
  } catch (error) {
    return failRoute(error, [
      whenError(PackEmptyError, 400),
      whenError(PackLimitError, 400),
    ]);
  }
});
