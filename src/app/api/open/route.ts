import type { NextResponse } from "next/server";
import { getAppShareUrl } from "@/features/telegram/index.server";
import { failRoute, jsonError, jsonOk } from "@/shared/api";
import { APP_SHARE_TEXT, LOAD_FAILED } from "@/shared/lib/core";

export async function GET(): Promise<NextResponse> {
  try {
    const url = await getAppShareUrl();
    if (!url) {
      return jsonError(LOAD_FAILED, 404);
    }

    return jsonOk({ url, text: APP_SHARE_TEXT });
  } catch (error) {
    return failRoute(error);
  }
}
