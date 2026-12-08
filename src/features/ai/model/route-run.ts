import type { NextResponse } from "next/server";

import {
  ReviewError,
  rankPlateCatalog,
  reviewStatus,
  toPlateFoodRef,
} from "@/entities/ai";
import { listFoods } from "@/entities/food/index.server";
import { trackAiRequest } from "@/entities/growth/analytics/index.server";
import { failRoute, jsonError, jsonOk } from "@/shared/api";

type AiKind = Parameters<typeof trackAiRequest>[1];

export function whenReviewError(error: unknown): NextResponse | null {
  if (!(error instanceof ReviewError)) {
    return null;
  }

  return jsonError(
    error.message,
    reviewStatus(error.code),
    error.code === "QUOTA" ? { remaining: 0 } : undefined,
  );
}

/** Runs one AI call, records the same request events, and maps `ReviewError`. */
export async function runTrackedAi(
  userId: string,
  kind: AiKind,
  run: () => Promise<unknown>,
  options?: { reportEmpty?: boolean },
): Promise<NextResponse> {
  try {
    const result = await run();
    await trackAiRequest(userId, kind, true);
    return jsonOk(result);
  } catch (error) {
    const empty =
      options?.reportEmpty === true &&
      error instanceof ReviewError &&
      error.code === "EMPTY";
    await trackAiRequest(
      userId,
      kind,
      false,
      options?.reportEmpty ? (empty ? "empty" : "error") : undefined,
    );
    return failRoute(error, [whenReviewError]);
  }
}

export async function loadRankedPlateCatalog(userId: string): Promise<{
  allRefs: ReturnType<typeof toPlateFoodRef>[];
  catalog: ReturnType<typeof toPlateFoodRef>[];
}> {
  const [all, recent] = await Promise.all([
    listFoods(userId, "all"),
    listFoods(userId, "recent"),
  ]);
  return {
    allRefs: all.map(toPlateFoodRef),
    catalog: rankPlateCatalog(all, recent).map(toPlateFoodRef),
  };
}
