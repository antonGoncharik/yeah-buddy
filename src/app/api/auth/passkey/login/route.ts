import type { NextResponse } from "next/server";

import {
  browserAuthFailure,
  finishPasskeyLogin,
} from "@/features/browser-auth/index.server";

import { jsonError, jsonOk, rateLimitIp } from "@/shared/api";
import { CHECK_FIELDS } from "@/shared/lib/core";

export async function POST(request: Request): Promise<NextResponse> {
  const limited = rateLimitIp(request, "passkey_login", 20, 60_000);
  if (limited) {
    return limited;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(CHECK_FIELDS, 400);
  }

  try {
    const signedIn = await finishPasskeyLogin(request, body);
    return jsonOk({ ok: true, userId: signedIn.userId });
  } catch (error) {
    return browserAuthFailure(error);
  }
}
