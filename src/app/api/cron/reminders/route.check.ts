import { LOAD_FAILED } from "@/shared/lib/core";

import { GET, POST } from "./route";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

function cronRequest() {
  return new Request("https://app.test/api/cron/reminders", {
    headers: { authorization: "Bearer not-the-secret" },
  });
}

export default (async () => {
  for (const call of [GET, POST]) {
    const response = await call(cronRequest());
    assertEqual(response.status, 500, "reminders cron without server env");
    assertEqual(
      await response.json(),
      { error: LOAD_FAILED },
      "reminders cron body",
    );
  }
})();
