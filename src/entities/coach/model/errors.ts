import {
  COACH_LINK_DEAD,
  COACH_LINK_LIMIT,
  COACH_LINK_OWN,
  COACH_LINK_TAKEN,
  COACH_LINK_UNAVAILABLE,
  messageErrorClass,
} from "@/shared/lib/core";

export const CoachNotFoundError = messageErrorClass(
  "CoachNotFoundError",
  COACH_LINK_DEAD,
);
export const CoachTakenError = messageErrorClass(
  "CoachTakenError",
  COACH_LINK_TAKEN,
);
export const CoachOwnError = messageErrorClass("CoachOwnError", COACH_LINK_OWN);
export const CoachLimitError = messageErrorClass(
  "CoachLimitError",
  COACH_LINK_LIMIT,
);
export const CoachShareError = messageErrorClass(
  "CoachShareError",
  COACH_LINK_UNAVAILABLE,
);
