import { parseBuddyStartPayload } from "@/entities/buddy/@x/growth/analytics";
import { parseCoachStartPayload } from "@/entities/coach/@x/growth/analytics";
import { parseMealDraftStartPayload } from "@/entities/meal-chat/@x/growth/analytics";
import {
  isPackToken,
  parseBarbellStartPayload,
  parseProgramStartPayload,
} from "@/entities/share/@x/growth/analytics";
import { FIRST_START_KINDS, type FirstStartKind } from "@/shared/lib/core";
import { parseLandingStartPayload } from "@/shared/lib/telegram";

export { FIRST_START_KINDS, type FirstStartKind };

export function classifyStartAttribution(
  raw: string,
): { kind: FirstStartKind; ref: string } | null {
  const value = raw.trim();
  if (!value) {
    return null;
  }

  const landing = parseLandingStartPayload(value);
  if (landing) {
    return { kind: "landing", ref: landing.ref };
  }

  const coach = parseCoachStartPayload(value);
  if (coach) {
    return { kind: "coach", ref: value };
  }

  const buddy = parseBuddyStartPayload(value);
  if (buddy) {
    return { kind: "buddy", ref: value };
  }

  const meal = parseMealDraftStartPayload(value);
  if (meal) {
    return { kind: "meal", ref: value };
  }

  if (parseBarbellStartPayload(value)) {
    return { kind: "barbell", ref: value };
  }

  const program = parseProgramStartPayload(value);
  if (program) {
    return { kind: "program", ref: value };
  }

  if (isPackToken(value)) {
    return { kind: "pack", ref: value };
  }

  return null;
}
