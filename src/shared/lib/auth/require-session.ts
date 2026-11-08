import type { NextResponse } from "next/server";

import { jsonError } from "@/shared/api";
import { OPEN_VIA_BOT } from "@/shared/lib/core";
import { getSession, type SessionPayload } from "./session";

export async function requireSession(): Promise<
  { session: SessionPayload } | { response: NextResponse }
> {
  const session = await getSession();
  if (!session) {
    return {
      response: jsonError(OPEN_VIA_BOT, 401),
    };
  }

  return { session };
}
