import {
  BuddyNotFoundError,
  BuddyOwnError,
  BuddyTakenError,
  readBuddyToken,
} from "@/entities/buddy";
import { trackEvent } from "@/entities/growth/analytics/index.server";
import { claimBuddyGrant } from "@/features/buddy/index.server";
import { claimTokenRoute } from "@/shared/api/index.server";

export const POST = claimTokenRoute({
  readToken: readBuddyToken,
  notFound: BuddyNotFoundError,
  own: BuddyOwnError,
  taken: BuddyTakenError,
  claim: claimBuddyGrant,
  track: (userId) => trackEvent(userId, "buddy_claim"),
});
