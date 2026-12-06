import type { NextResponse } from "next/server";

import {
  beginPasskeyLogin,
  browserAuthFailure,
} from "@/features/browser-auth/index.server";

import { jsonOk, rateLimitIp } from "@/shared/api";

export async function POST(request: Request): Promise<NextResponse> {
  const limited = rateLimitIp(request, "passkey_login_options", 20, 60_000);
  if (limited) {
    return limited;
  }

  try {
    return jsonOk(await beginPasskeyLogin(request));
  } catch (error) {
    return browserAuthFailure(error);
  }
}
