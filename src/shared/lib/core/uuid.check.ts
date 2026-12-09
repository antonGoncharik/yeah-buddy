import { isUuid } from "./uuid";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const valid = "11111111-1111-4111-8111-111111111111";
assertEqual(isUuid(valid), true, "uuid v4");
assertEqual(isUuid(valid.toUpperCase()), true, "uuid case");
assertEqual(
  isUuid("11111111-1111-0111-8111-111111111111"),
  false,
  "nil version",
);
assertEqual(
  isUuid("11111111-1111-4111-c111-111111111111"),
  false,
  "bad variant",
);
assertEqual(isUuid("not-a-uuid"), false, "junk");
assertEqual(isUuid(`${valid} `), false, "trailing space");
