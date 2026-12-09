import { CHECK_FIELDS } from "@/shared/lib/core";

import { POST } from "./route";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

export default (async () => {
  const response = await POST(
    new Request("https://app.test/api/auth/passkey/login", {
      method: "POST",
      body: "not-json",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": "203.0.113.11",
      },
    }),
  );
  assertEqual(response.status, 400, "broken passkey login");
  assertEqual(await response.json(), { error: CHECK_FIELDS }, "passkey copy");
})();
