import { GET } from "./route";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

export default (async () => {
  const response = await GET();
  assertEqual(response.status, 503, "missing database is unhealthy");
  assertEqual(await response.json(), { error: "unhealthy" }, "unhealthy body");
})();
