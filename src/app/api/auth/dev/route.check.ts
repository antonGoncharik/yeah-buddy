import { POST } from "./route";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

export default (async () => {
  const response = await POST();
  assertEqual(response.status, 404, "dev auth stays closed");
  assertEqual(await response.json(), { error: "Not found" }, "dev auth body");
})();
