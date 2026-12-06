import { createHash, createHmac, timingSafeEqual } from "node:crypto";

import type { TelegramWebAppUser } from "./verify-init-data";

const LOGIN_WIDGET_MAX_AGE_SECONDS = 24 * 60 * 60;
const MAX_FIELDS = 12;
const MAX_VALUE_LENGTH = 512;

const ALLOWED_FIELDS = new Set([
  "id",
  "first_name",
  "last_name",
  "username",
  "photo_url",
  "auth_date",
  "hash",
]);

export function verifyTelegramLoginWidget(
  fields: Record<string, string>,
  botToken: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): TelegramWebAppUser | null {
  if (!botToken) {
    return null;
  }

  const names = Object.keys(fields);
  if (names.length === 0 || names.length > MAX_FIELDS) {
    return null;
  }
  if (!names.every((name) => ALLOWED_FIELDS.has(name))) {
    return null;
  }

  const hash = fields.hash;
  if (!hash || !/^[a-f0-9]{64}$/i.test(hash)) {
    return null;
  }

  for (const value of Object.values(fields)) {
    if (typeof value !== "string" || value.length > MAX_VALUE_LENGTH) {
      return null;
    }
  }

  const dataCheckString = names
    .filter((name) => name !== "hash")
    .sort((left, right) => left.localeCompare(right))
    .map((name) => `${name}=${fields[name]}`)
    .join("\n");

  const secretKey = createHash("sha256").update(botToken).digest();
  const computedHash = createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest("hex");

  if (!safeEqualHex(hash, computedHash)) {
    return null;
  }

  const authDate = Number(fields.auth_date);
  const id = Number(fields.id);
  if (
    !Number.isSafeInteger(authDate) ||
    !Number.isSafeInteger(id) ||
    id <= 0 ||
    authDate <= 0
  ) {
    return null;
  }

  if (
    authDate > nowSeconds + 60 ||
    nowSeconds - authDate > LOGIN_WIDGET_MAX_AGE_SECONDS
  ) {
    return null;
  }

  return {
    id,
    username: emptyToNull(fields.username),
    first_name: emptyToNull(fields.first_name),
    language_code: null,
  };
}

function emptyToNull(value: string | undefined): string | null {
  if (!value) {
    return null;
  }
  return value;
}

function safeEqualHex(left: string, right: string): boolean {
  try {
    const leftBuffer = Buffer.from(left, "hex");
    const rightBuffer = Buffer.from(right, "hex");
    if (leftBuffer.length === 0 || leftBuffer.length !== rightBuffer.length) {
      return false;
    }
    return timingSafeEqual(leftBuffer, rightBuffer);
  } catch {
    return false;
  }
}
