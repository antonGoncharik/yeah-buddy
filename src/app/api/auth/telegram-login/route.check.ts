import { getServerEnv } from "@/shared/config/index.server";
import {
  BROWSER_SIGN_IN_FAILED,
  CHECK_FIELDS,
  LOAD_FAILED,
} from "@/shared/lib/core";

import { POST } from "./route";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

function loginEnvConfigured(): boolean {
  try {
    getServerEnv();
    return true;
  } catch {
    return false;
  }
}

function loginRequest(body: BodyInit) {
  return new Request("https://app.test/api/auth/telegram-login", {
    method: "POST",
    body,
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": "203.0.113.10",
    },
  });
}

export default (async () => {
  const broken = await POST(loginRequest("not-json"));
  assertEqual(broken.status, 400, "broken login body");
  assertEqual(await broken.json(), { error: CHECK_FIELDS }, "broken copy");

  const partial = await POST(loginRequest(JSON.stringify({ id: "1" })));
  assertEqual(partial.status, 400, "partial login body");

  const shaped = await POST(
    loginRequest(
      JSON.stringify({
        id: "1",
        auth_date: "1700000000",
        hash: "a".repeat(64),
      }),
    ),
  );
  if (loginEnvConfigured()) {
    assertEqual(shaped.status, 401, "shaped login rejected");
    assertEqual(
      await shaped.json(),
      { error: BROWSER_SIGN_IN_FAILED },
      "shaped login copy",
    );
  } else {
    assertEqual(shaped.status, 500, "login without server env");
    assertEqual(await shaped.json(), { error: LOAD_FAILED }, "login env copy");
  }
})();
