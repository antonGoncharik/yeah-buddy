import assert from "node:assert/strict";

import { prPushLine } from "./pr-push";

assert.equal(prPushLine([]), null);
assert.equal(
  prPushLine(["присед"]),
  "🏆 Новый рекорд в «присед». Карточку можно отправить из дневника.",
);

export default Promise.resolve();
