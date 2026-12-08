import { createPackToken, isPackToken, PACK_TOKEN_LENGTH } from "./token";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(isPackToken("short"), false, "seven characters is too short");
assertEqual(isPackToken("abcdefgh"), true, "eight characters is a token");
assertEqual(isPackToken("abc/defg"), false, "a slash is not a token");
assertEqual(
  isPackToken(`${"a".repeat(65)}`),
  false,
  "65 characters is too long",
);

const token = createPackToken();
assertEqual(token.length, PACK_TOKEN_LENGTH, "a new token is 12 characters");
assertEqual(isPackToken(token), true, "a new token matches");

console.log("pack token ok");
