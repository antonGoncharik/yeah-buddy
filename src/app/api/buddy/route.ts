import { BuddyLimitError, BuddyShareError } from "@/entities/buddy";
import { issueBuddyLink, loadBuddyHome } from "@/features/buddy/index.server";

import { whenError } from "@/shared/api";
import { resourceCollectionRoute } from "@/shared/api/index.server";

const routes = resourceCollectionRoute({
  load: loadBuddyHome,
  create: issueBuddyLink,
  createErrors: [
    whenError(BuddyLimitError, 409),
    whenError(BuddyShareError, 503),
  ],
});

export const GET = routes.GET;
export const POST = routes.POST;
