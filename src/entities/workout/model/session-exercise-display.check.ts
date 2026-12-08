import { trackInfoLine } from "./session-exercise-display";
import type { SessionTrackInfo } from "./types/plan";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

function track(patch: Partial<SessionTrackInfo> = {}): SessionTrackInfo {
  return {
    exercise_id: "ex",
    name: "Жим",
    step: 1,
    total: 4,
    weight: 80,
    next_weight: null,
    finished: false,
    ...patch,
  };
}

assertEqual(trackInfoLine(track({ weight: null }), false), "", "no weight yet");
assertEqual(
  trackInfoLine(track(), true),
  "80 кг",
  "a finished step shows kilograms",
);
assertEqual(
  trackInfoLine(track({ next_weight: 82.5 }), false),
  "80 кг · дальше 82.5 кг",
  "the next step is named",
);
assertEqual(
  trackInfoLine(track(), false),
  "80 кг · дальше после недели",
  "without a next weight, wait a week",
);

console.log("session exercise display ok");
