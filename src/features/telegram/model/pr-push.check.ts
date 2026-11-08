import assert from "node:assert/strict";

import { prPushLine } from "./pr-push";

assert.equal(prPushLine([]), null);
assert(prPushLine(["присед"])?.includes("присед"));

export default Promise.resolve();
