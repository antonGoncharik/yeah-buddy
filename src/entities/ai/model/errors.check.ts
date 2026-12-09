import { reviewStatus } from "./errors";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(reviewStatus("NO_KEY"), 503, "missing key");
assertEqual(reviewStatus("EMPTY"), 422, "empty model result");
assertEqual(reviewStatus("BUSY"), 429, "busy");
assertEqual(reviewStatus("QUOTA"), 429, "quota");
assertEqual(reviewStatus("LIMIT"), 429, "limit");
assertEqual(reviewStatus("GEMINI"), 502, "upstream");
