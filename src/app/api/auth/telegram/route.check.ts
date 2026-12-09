import { getServerEnv } from "@/shared/config/index.server";
import { LOAD_FAILED, OPEN_VIA_BOT } from "@/shared/lib/core";

import { POST } from "./route";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

function serverEnvConfigured(): boolean {
  try {
    getServerEnv();
    return true;
  } catch {
    return false;
  }
}

async function post(body: BodyInit) {
  return POST(
    new Request("https://app.test/api/auth/telegram", {
      method: "POST",
      body,
      headers: { "content-type": "application/json" },
    }),
  );
}

export default (async () => {
  const broken = await post("not-json");
  assertEqual(broken.status, 401, "broken telegram body");
  assertEqual(await broken.json(), { error: OPEN_VIA_BOT }, "broken copy");

  const empty = await post(JSON.stringify({}));
  assertEqual(empty.status, 401, "empty telegram body");
  assertEqual(await empty.json(), { error: OPEN_VIA_BOT }, "empty copy");

  const blank = await post(JSON.stringify({ initData: "" }));
  assertEqual(blank.status, 401, "blank init data");
  assertEqual(await blank.json(), { error: OPEN_VIA_BOT }, "blank copy");

  const spaced = await post(JSON.stringify({ initData: "   " }));
  if (serverEnvConfigured()) {
    assertEqual(spaced.status, 401, "spaced init data is rejected");
    assertEqual(
      await spaced.json(),
      { error: OPEN_VIA_BOT },
      "spaced init data copy",
    );
  } else {
    assertEqual(
      spaced.status,
      500,
      "spaces are a body, then the server is not configured",
    );
    assertEqual(
      await spaced.json(),
      { error: LOAD_FAILED },
      "spaces fail closed",
    );
  }
})();
