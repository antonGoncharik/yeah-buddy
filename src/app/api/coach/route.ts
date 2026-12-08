import { CoachLimitError, CoachShareError } from "@/entities/coach";
import { issueCoachLink, loadCoachHome } from "@/features/coach/index.server";

import { whenError } from "@/shared/api";
import { resourceCollectionRoute } from "@/shared/api/index.server";

const routes = resourceCollectionRoute({
  load: loadCoachHome,
  create: issueCoachLink,
  createErrors: [
    whenError(CoachLimitError, 409),
    whenError(CoachShareError, 503),
  ],
});

export const GET = routes.GET;
export const POST = routes.POST;
