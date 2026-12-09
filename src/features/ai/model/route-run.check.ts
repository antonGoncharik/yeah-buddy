import { ReviewError } from "@/entities/ai";

import { whenReviewError } from "./route-run";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

export default (async () => {
  assertEqual(whenReviewError(new Error("other")), null, "unrelated error");

  const empty = whenReviewError(new ReviewError("EMPTY", "Пусто."));
  if (!empty) {
    throw new Error("empty review error");
  }
  assertEqual(empty.status, 422, "empty status");
  assertEqual(await empty.json(), { error: "Пусто." }, "empty body");

  const quota = whenReviewError(new ReviewError("QUOTA", "Лимит."));
  if (!quota) {
    throw new Error("quota review error");
  }
  assertEqual(quota.status, 429, "quota status");
  assertEqual(
    await quota.json(),
    { error: "Лимит.", remaining: 0 },
    "quota tells the client nothing is left",
  );
})();
