import { cookies } from "next/headers";

import { getServerEnv } from "@/shared/config/index.server";

import {
  createPasskeyChallengeToken,
  type PasskeyChallenge,
  type PasskeyChallengePurpose,
  readPasskeyChallengeToken,
} from "./passkey-challenge-token";

export const PASSKEY_CHALLENGE_COOKIE = "yb_passkey";
const CHALLENGE_MAX_AGE_SECONDS = 5 * 60;

export async function setPasskeyChallengeCookie(
  claims: PasskeyChallenge,
): Promise<void> {
  const token = await createPasskeyChallengeToken(claims, secretKey());
  const store = await cookies();
  store.set(
    PASSKEY_CHALLENGE_COOKIE,
    token,
    cookieOptions(CHALLENGE_MAX_AGE_SECONDS),
  );
}

export async function takePasskeyChallenge(
  purpose: PasskeyChallengePurpose,
): Promise<string | null> {
  const store = await cookies();
  const token = store.get(PASSKEY_CHALLENGE_COOKIE)?.value;
  store.set(PASSKEY_CHALLENGE_COOKIE, "", cookieOptions(0));
  if (!token) {
    return null;
  }
  const claims = await readPasskeyChallengeToken(token, secretKey());
  if (!claims || claims.purpose !== purpose) {
    return null;
  }
  return claims.challenge;
}

function secretKey(): Uint8Array {
  return new TextEncoder().encode(getServerEnv().SESSION_SECRET);
}

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}
