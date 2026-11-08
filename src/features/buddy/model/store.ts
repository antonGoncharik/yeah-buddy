import {
  BuddyLimitError,
  BuddyNotFoundError,
  BuddyOwnError,
  BuddyShareError,
  BuddyTakenError,
} from "@/entities/buddy";
import type { IssuedGrantLink } from "@/entities/growth/grants";
import { createGrantStore } from "@/entities/growth/grants/index.server";

import { getBuddyShareUrl } from "@/features/telegram/@x/buddy/index.server";

import { BUDDY_SHARE_TEXT } from "@/shared/lib/core";

const grants = createGrantStore({
  table: "buddy_grants",
  claimantColumn: "buddy_user_id",
  shareText: BUDDY_SHARE_TEXT,
  claimedFallback: "Друг",
  athleteFallback: "Подопечный",
  shareUrl: getBuddyShareUrl,
  boardAccess: "claimant",
  errors: {
    notFound: BuddyNotFoundError,
    taken: BuddyTakenError,
    own: BuddyOwnError,
    limit: BuddyLimitError,
    share: BuddyShareError,
  },
});

export type IssuedBuddyLink = IssuedGrantLink;

export const loadBuddyHome = grants.loadHome;
export const issueBuddyLink = grants.issueLink;
export const renewBuddyGrant = grants.renewGrant;
export const revokeBuddyGrant = grants.revokeGrant;
export const claimBuddyGrant = grants.claimGrant;
export const requireBuddyBoardGrant = grants.requireBoard;
