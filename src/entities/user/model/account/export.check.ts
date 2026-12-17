import { accountExportFilename } from "./export-shape";
import { ACCOUNT_USER_ID_TABLES } from "./tables";

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  if (actual !== expected) {
    throw new Error(
      `${label}: got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`,
    );
  }
}

assertEqual(
  accountExportFilename("2026-09-17T20:00:00.000Z"),
  "yeah-buddy-2026-09-17.json",
  "iso timestamp",
);
assertEqual(accountExportFilename("nope"), "yeah-buddy.json", "fallback");

const tables = new Set<string>(ACCOUNT_USER_ID_TABLES);
for (const name of [
  "user_settings",
  "foods",
  "days",
  "meals",
  "meal_items",
  "workout_sessions",
  "workout_sets",
  "workout_schedule_overrides",
  "passkey_credentials",
]) {
  if (!tables.has(name)) {
    throw new Error(`export dropped ${name}`);
  }
}

console.log("account export ok");
