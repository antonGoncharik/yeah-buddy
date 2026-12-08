import {
  BUDDY_LINK_DEAD,
  BUDDY_LINK_LIMIT,
  BUDDY_LINK_OWN,
  BUDDY_LINK_TAKEN,
  BUDDY_LINK_UNAVAILABLE,
  messageErrorClass,
} from "@/shared/lib/core";

export const BuddyNotFoundError = messageErrorClass(
  "BuddyNotFoundError",
  BUDDY_LINK_DEAD,
);
export const BuddyTakenError = messageErrorClass(
  "BuddyTakenError",
  BUDDY_LINK_TAKEN,
);
export const BuddyOwnError = messageErrorClass("BuddyOwnError", BUDDY_LINK_OWN);
export const BuddyLimitError = messageErrorClass(
  "BuddyLimitError",
  BUDDY_LINK_LIMIT,
);
export const BuddyShareError = messageErrorClass(
  "BuddyShareError",
  BUDDY_LINK_UNAVAILABLE,
);
