import type { NextResponse } from "next/server";

import { failRoute, jsonOk } from "@/shared/api";
import { getServerEnv } from "@/shared/config/index.server";

export async function GET(): Promise<NextResponse> {
  try {
    const username = getServerEnv()
      .TELEGRAM_BOT_USERNAME?.trim()
      .replace(/^@/, "");
    return jsonOk({
      botUsername: username && username.length > 0 ? username : null,
    });
  } catch (error) {
    return failRoute(error);
  }
}
