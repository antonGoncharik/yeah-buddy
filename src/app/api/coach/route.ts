import { CoachLimitError, CoachShareError } from "@/entities/coach";
import { issueCoachLink, loadCoachHome } from "@/features/coach/index.server";

import { jsonOk, whenError } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

export const GET = sessionRoute(async (session) => {
  return jsonOk(await loadCoachHome(session.userId));
});

export const POST = sessionRoute(
  async (session) => {
    return jsonOk(await issueCoachLink(session.userId));
  },
  [whenError(CoachLimitError, 409), whenError(CoachShareError, 503)],
);
