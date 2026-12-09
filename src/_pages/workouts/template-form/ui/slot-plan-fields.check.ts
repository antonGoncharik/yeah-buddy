import { numericDraftSettled, repsDraftToCommit } from "./slot-plan-fields";

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: ${left} !== ${right}`);
  }
}

assertEqual(repsDraftToCommit("6"), { reps: 6, reps_to: null }, "single reps");
assertEqual(repsDraftToCommit("6-"), null, "open range");
assertEqual(repsDraftToCommit("8-1"), null, "partial range");
assertEqual(
  repsDraftToCommit("8-12"),
  { reps: 8, reps_to: 12 },
  "hyphen range",
);
assertEqual(
  repsDraftToCommit("8–12"),
  { reps: 8, reps_to: 12 },
  "en dash range",
);
assertEqual(numericDraftSettled("2."), false, "trailing dot");
assertEqual(numericDraftSettled("2.5"), true, "decimal");
assertEqual(numericDraftSettled("2,5"), true, "comma decimal");
assertEqual(numericDraftSettled(""), false, "empty");
assertEqual(numericDraftSettled("-"), false, "sign only");
