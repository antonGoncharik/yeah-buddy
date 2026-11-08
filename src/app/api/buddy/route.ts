import { BuddyLimitError, BuddyShareError } from "@/entities/buddy";
import { issueBuddyLink, loadBuddyHome } from "@/features/buddy/index.server";

import { jsonOk, whenError } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

export const GET = sessionRoute(async (session) => {
  return jsonOk(await loadBuddyHome(session.userId));
});

export const POST = sessionRoute(
  async (session) => {
    return jsonOk(await issueBuddyLink(session.userId));
  },
  [whenError(BuddyLimitError, 409), whenError(BuddyShareError, 503)],
);
