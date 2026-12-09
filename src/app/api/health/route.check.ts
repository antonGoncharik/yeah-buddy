import { getServerEnv } from "@/shared/config/index.server";

import { GET } from "./route";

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

export default (async () => {
  const response = await GET();
  const body = await response.json();
  if (!serverEnvConfigured()) {
    assertEqual(response.status, 503, "missing database is unhealthy");
    assertEqual(body, { error: "unhealthy" }, "unhealthy body");
    return;
  }
  if (response.status === 200) {
    assertEqual(body, { ok: true }, "database ping is healthy");
    return;
  }
  assertEqual(response.status, 503, "database ping is unhealthy");
  assertEqual(body, { error: "unhealthy" }, "unhealthy body");
})();
