import {
  CoachNotFoundError,
  CoachOwnError,
  CoachTakenError,
  readCoachToken,
} from "@/entities/coach";
import { trackEvent } from "@/entities/growth/analytics/index.server";
import { claimCoachGrant } from "@/features/coach/index.server";
import { claimTokenRoute } from "@/shared/api/index.server";

export const POST = claimTokenRoute({
  readToken: readCoachToken,
  notFound: CoachNotFoundError,
  own: CoachOwnError,
  taken: CoachTakenError,
  claim: claimCoachGrant,
  track: (userId) => trackEvent(userId, "coach_claim"),
});
