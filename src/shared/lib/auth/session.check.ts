import { SignJWT } from "jose";
import { createSessionToken, readSessionToken } from "./session";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const SECRET = "session-secret-for-unit-checks-32b";

export default (async () => {
  process.env.SUPABASE_URL ??= "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY ??= "service-role-key";
  process.env.TELEGRAM_BOT_TOKEN ??= "telegram-bot-token";
  process.env.TELEGRAM_WEBHOOK_SECRET ??= "telegram-webhook-secret";
  process.env.SESSION_SECRET ??= SECRET;

  const token = await createSessionToken({ userId: "user-1", telegramId: 42 });
  assertEqual(
    await readSessionToken(token),
    { userId: "user-1", telegramId: 42 },
    "a session token round-trips",
  );

  const flipped = `${token.slice(0, -1)}${token.endsWith("a") ? "b" : "a"}`;
  assertEqual(
    await readSessionToken(flipped),
    null,
    "a tampered token is dropped",
  );

  const secret = new TextEncoder().encode(process.env.SESSION_SECRET);
  const named = await new SignJWT({ telegram_id: "42" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("user-1")
    .setExpirationTime("1h")
    .sign(secret);
  assertEqual(
    await readSessionToken(named),
    null,
    "a text telegram id is dropped",
  );

  console.log("session token ok");
})();
