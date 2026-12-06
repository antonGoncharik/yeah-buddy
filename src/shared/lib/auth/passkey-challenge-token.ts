import { jwtVerify, SignJWT } from "jose";

const CHALLENGE_MAX_AGE_SECONDS = 5 * 60;

export type PasskeyChallengePurpose = "register" | "login";

export type PasskeyChallenge = {
  purpose: PasskeyChallengePurpose;
  challenge: string;
};

export async function createPasskeyChallengeToken(
  claims: PasskeyChallenge,
  secret: Uint8Array,
): Promise<string> {
  return new SignJWT({
    purpose: claims.purpose,
    challenge: claims.challenge,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${CHALLENGE_MAX_AGE_SECONDS}s`)
    .sign(secret);
}

export async function readPasskeyChallengeToken(
  token: string,
  secret: Uint8Array,
): Promise<PasskeyChallenge | null> {
  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });
    const purpose = payload.purpose;
    const challenge = payload.challenge;
    if (purpose !== "register" && purpose !== "login") {
      return null;
    }
    if (typeof challenge !== "string" || !isChallenge(challenge)) {
      return null;
    }
    return { purpose, challenge };
  } catch {
    return null;
  }
}

function isChallenge(value: string): boolean {
  return (
    value.length >= 16 && value.length <= 256 && /^[A-Za-z0-9_-]+$/.test(value)
  );
}
