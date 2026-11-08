import { buddyStartPayload } from "@/entities/buddy/@x/growth/analytics";
import { coachStartPayload } from "@/entities/coach/@x/growth/analytics";
import { mealDraftStartPayload } from "@/entities/meal-chat/@x/growth/analytics";
import {
  createPackToken,
  programStartPayload,
} from "@/entities/share/@x/growth/analytics";
import { landingStartPayload } from "@/shared/lib/telegram";
import { classifyStartAttribution } from "./start-attribution";

function assert(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(label);
  }
}

const pack = createPackToken();
const coach = classifyStartAttribution(coachStartPayload(pack));
assert(coach?.kind === "coach", "coach link");

const buddy = classifyStartAttribution(buddyStartPayload(pack));
assert(buddy?.kind === "buddy", "buddy link");

const meal = classifyStartAttribution(mealDraftStartPayload(pack));
assert(meal?.kind === "meal", "meal draft link");

const barbell = classifyStartAttribution("barbell");
assert(barbell?.kind === "barbell", "barbell");

const program = classifyStartAttribution(programStartPayload("full_body"));
assert(program?.kind === "program", "program");

const plainPack = classifyStartAttribution(pack);
assert(plainPack?.kind === "pack", "pack token");

const landing = classifyStartAttribution(landingStartPayload("hero"));
assert(landing?.kind === "landing", "landing");

assert(classifyStartAttribution("") == null, "empty");

console.log("start attribution ok");
