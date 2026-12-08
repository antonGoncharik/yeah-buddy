import assert from "node:assert/strict";

import {
  inQuietHours,
  reminderExtraBlocked,
} from "@/shared/lib/telegram/index.server";

import { weeklyDigestText } from "./weekly-digest";

assert.equal(inQuietHours(22, 22, 8), true);
assert.equal(inQuietHours(12, 22, 8), false);
assert.equal(reminderExtraBlocked(1), false);
assert.equal(reminderExtraBlocked(2), true);
const digest = weeklyDigestText({
  proteinHit: 5,
  proteinDays: 7,
  gymSessions: 3,
  gymPrevious: 4,
  weightDelta: -0.4,
  records: 1,
});
assert(digest.startsWith("📅 Неделя:"), "digest keeps the week numbers");
assert(digest.includes("5/7"), "digest counts protein days");
assert(
  digest.includes("на прошлой неделе 4"),
  "digest compares with the week before",
);
assert(digest.includes("прошлой неделе"), "digest compares week averages");
assert(digest.includes("рекорд"), "digest names a new record");
assert(
  !weeklyDigestText({
    proteinHit: 0,
    proteinDays: 0,
    gymSessions: 2,
    gymPrevious: 2,
    weightDelta: null,
    records: 0,
  }).includes("из"),
  "a flat week adds no comparison",
);

export default Promise.resolve();
