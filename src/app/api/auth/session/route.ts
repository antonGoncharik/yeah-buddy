import type { NextResponse } from "next/server";

import { failRoute, jsonError, jsonOk } from "@/shared/api";
import { getSession } from "@/shared/lib/auth/index.server";
import { OPEN_VIA_BOT } from "@/shared/lib/core";

export async function GET(): Promise<NextResponse> {
  try {
    const session = await getSession();
    if (!session) {
      return jsonError(OPEN_VIA_BOT, 401);
    }
    return jsonOk({ ok: true, userId: session.userId });
  } catch (error) {
    return failRoute(error);
  }
}
