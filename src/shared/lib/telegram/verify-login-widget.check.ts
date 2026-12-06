import { createHash, createHmac } from "node:crypto";

import { verifyTelegramLoginWidget } from "./verify-login-widget";

const TOKEN = "123456:test-token";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

function signedWidget(
  fields: Record<string, string>,
  token = TOKEN,
): Record<string, string> {
  const dataCheckString = Object.keys(fields)
    .filter((name) => name !== "hash")
    .sort((left, right) => left.localeCompare(right))
    .map((name) => `${name}=${fields[name]}`)
    .join("\n");
  const secretKey = createHash("sha256").update(token).digest();
  const hash = createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest("hex");
  return { ...fields, hash };
}

const now = Math.floor(Date.now() / 1000);
const valid = signedWidget({
  auth_date: String(now),
  first_name: "Антон",
  id: "42",
  username: "anton",
});

assertEqual(
  verifyTelegramLoginWidget(valid, TOKEN, now),
  {
    id: 42,
    username: "anton",
    first_name: "Антон",
    language_code: null,
  },
  "valid widget",
);
assertEqual(
  verifyTelegramLoginWidget(valid, "other", now),
  null,
  "wrong token",
);
assertEqual(
  verifyTelegramLoginWidget(
    { ...valid, hash: `${valid.hash.slice(0, 62)}00` },
    TOKEN,
    now,
  ),
  null,
  "tampered hash",
);
assertEqual(
  verifyTelegramLoginWidget(
    signedWidget({
      auth_date: String(now - 24 * 60 * 60 - 5),
      id: "42",
    }),
    TOKEN,
    now,
  ),
  null,
  "expired auth_date",
);
assertEqual(
  verifyTelegramLoginWidget(
    signedWidget({ auth_date: String(now), id: "0" }),
    TOKEN,
    now,
  ),
  null,
  "zero id",
);
assertEqual(verifyTelegramLoginWidget(valid, "", now), null, "empty token");

const initDataStyle = createHmac("sha256", "WebAppData").update(TOKEN).digest();
const initHash = createHmac("sha256", initDataStyle)
  .update(["auth_date", "id"].map((key) => `${key}=${valid[key]}`).join("\n"))
  .digest("hex");
assertEqual(
  verifyTelegramLoginWidget({ ...valid, hash: initHash }, TOKEN, now),
  null,
  "initData secret does not pass",
);

console.log("verify-login-widget ok");
