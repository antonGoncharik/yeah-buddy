import type {
  AuthenticationResponseJSON,
  AuthenticatorTransportFuture,
  RegistrationResponseJSON,
} from "@simplewebauthn/server";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "@simplewebauthn/server";
import type { NextResponse } from "next/server";

import {
  deletePasskeyCredential,
  findPasskeyOwner,
  insertPasskeyCredential,
  listPasskeyCredentials,
  loadPasskeyAccount,
  PASSKEY_LIMIT,
  touchPasskeyCredential,
} from "@/entities/user/index.server";
import { failRoute, isRecord, jsonError } from "@/shared/api";
import {
  passkeyRelyingParty,
  passkeyRpNeedsHostname,
  setPasskeyChallengeCookie,
  setSessionCookie,
  takePasskeyChallenge,
} from "@/shared/lib/auth/index.server";
import {
  APP_NAME,
  BROWSER_SIGN_IN_FAILED,
  BROWSER_SIGN_IN_PASSKEY_MISSING,
  CHECK_FIELDS,
  LOAD_FAILED,
  PASSKEY_ALREADY,
  PASSKEY_IP_HOST,
  PASSKEY_TOO_MANY,
} from "@/shared/lib/core";

const TRANSPORTS: readonly AuthenticatorTransportFuture[] = [
  "ble",
  "cable",
  "hybrid",
  "internal",
  "nfc",
  "smart-card",
  "usb",
];

export class BrowserAuthError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "BrowserAuthError";
    this.status = status;
  }
}

export function whenBrowserAuth(error: unknown): NextResponse | null {
  if (error instanceof BrowserAuthError) {
    return jsonError(error.message, error.status);
  }
  return null;
}

export function browserAuthFailure(error: unknown): NextResponse {
  return whenBrowserAuth(error) ?? failRoute(error);
}

export async function beginPasskeyRegistration(
  userId: string,
  request: Request,
) {
  const account = await loadPasskeyAccount(userId);
  if (!account) {
    throw new BrowserAuthError(LOAD_FAILED, 401);
  }

  const existing = await listPasskeyCredentials(userId);
  if (existing.length >= PASSKEY_LIMIT) {
    throw new BrowserAuthError(PASSKEY_TOO_MANY, 400);
  }

  const party = partyFrom(request);
  const userName = account.username
    ? `@${account.username}`
    : `tg-${account.telegramId}`;
  const options = await generateRegistrationOptions({
    rpName: APP_NAME,
    rpID: party.rpID,
    userName,
    userID: new TextEncoder().encode(account.id),
    userDisplayName: account.firstName ?? userName,
    attestationType: "none",
    authenticatorSelection: {
      residentKey: "required",
      userVerification: "required",
    },
    excludeCredentials: existing.map((row) => ({
      id: row.credentialId,
      transports: knownTransports(row.transports),
    })),
  });

  await setPasskeyChallengeCookie({
    purpose: "register",
    challenge: options.challenge,
  });

  return options;
}

export async function finishPasskeyRegistration(
  userId: string,
  request: Request,
  body: unknown,
): Promise<void> {
  const response = readRegistration(body);
  if (!response) {
    throw new BrowserAuthError(CHECK_FIELDS, 400);
  }

  const party = partyFrom(request);
  const challenge = await takePasskeyChallenge("register");
  if (!challenge) {
    throw new BrowserAuthError(BROWSER_SIGN_IN_FAILED, 401);
  }

  let verification: Awaited<ReturnType<typeof verifyRegistrationResponse>>;
  try {
    verification = await verifyRegistrationResponse({
      response,
      expectedChallenge: challenge,
      expectedOrigin: party.origins,
      expectedRPID: party.rpID,
      requireUserVerification: true,
    });
  } catch {
    throw new BrowserAuthError(BROWSER_SIGN_IN_FAILED, 401);
  }

  if (!verification.verified) {
    throw new BrowserAuthError(BROWSER_SIGN_IN_FAILED, 401);
  }

  const credential = verification.registrationInfo.credential;
  const saved = await insertPasskeyCredential({
    credentialId: credential.id,
    userId,
    publicKey: new Uint8Array(credential.publicKey),
    counter: credential.counter,
    transports: response.response.transports ?? credential.transports ?? [],
  });

  if (saved === "duplicate") {
    throw new BrowserAuthError(PASSKEY_ALREADY, 409);
  }
}

export async function beginPasskeyLogin(request: Request) {
  const party = partyFrom(request);
  const options = await generateAuthenticationOptions({
    rpID: party.rpID,
    userVerification: "required",
  });
  await setPasskeyChallengeCookie({
    purpose: "login",
    challenge: options.challenge,
  });
  return options;
}

export async function finishPasskeyLogin(
  request: Request,
  body: unknown,
): Promise<{ userId: string }> {
  const response = readAuthentication(body);
  if (!response) {
    throw new BrowserAuthError(CHECK_FIELDS, 400);
  }

  const party = partyFrom(request);
  const challenge = await takePasskeyChallenge("login");
  if (!challenge) {
    throw new BrowserAuthError(BROWSER_SIGN_IN_FAILED, 401);
  }

  const owner = await findPasskeyOwner(response.id);
  if (!owner) {
    throw new BrowserAuthError(BROWSER_SIGN_IN_PASSKEY_MISSING, 404);
  }

  let verification: Awaited<ReturnType<typeof verifyAuthenticationResponse>>;
  try {
    verification = await verifyAuthenticationResponse({
      response,
      expectedChallenge: challenge,
      expectedOrigin: party.origins,
      expectedRPID: party.rpID,
      requireUserVerification: true,
      credential: {
        id: owner.credentialId,
        publicKey: ownedBytes(owner.publicKey),
        counter: owner.counter,
        transports: knownTransports(owner.transports),
      },
    });
  } catch {
    throw new BrowserAuthError(BROWSER_SIGN_IN_FAILED, 401);
  }

  if (!verification.verified) {
    throw new BrowserAuthError(BROWSER_SIGN_IN_FAILED, 401);
  }

  await touchPasskeyCredential(
    owner.credentialId,
    verification.authenticationInfo.newCounter,
  );
  await setSessionCookie({
    userId: owner.userId,
    telegramId: owner.telegramId,
  });

  return { userId: owner.userId };
}

export async function listBrowserPasskeys(
  userId: string,
): Promise<Array<{ id: string; createdAt: string }>> {
  const rows = await listPasskeyCredentials(userId);
  return rows.map((row) => ({
    id: row.credentialId,
    createdAt: row.createdAt,
  }));
}

export async function removeBrowserPasskey(
  userId: string,
  credentialId: string,
): Promise<void> {
  if (credentialId.length < 16 || credentialId.length > 512) {
    throw new BrowserAuthError(CHECK_FIELDS, 400);
  }
  await deletePasskeyCredential(userId, credentialId);
}

function partyFrom(request: Request) {
  const party = passkeyRelyingParty({
    requestUrl: request.url,
    configuredUrl: process.env.NEXT_PUBLIC_APP_URL,
    miniAppUrl: process.env.TELEGRAM_MINI_APP_URL,
    forwardedHost: request.headers.get("x-forwarded-host"),
    forwardedProto: request.headers.get("x-forwarded-proto"),
  });
  if (!party) {
    throw new BrowserAuthError(LOAD_FAILED, 500);
  }
  if (passkeyRpNeedsHostname(party.rpID)) {
    throw new BrowserAuthError(PASSKEY_IP_HOST, 400);
  }
  return party;
}

function knownTransports(
  values: readonly string[] | undefined,
): AuthenticatorTransportFuture[] | undefined {
  if (!values) {
    return undefined;
  }
  const transports = values.filter(
    (value): value is AuthenticatorTransportFuture =>
      (TRANSPORTS as readonly string[]).includes(value),
  );
  return transports.length > 0 ? transports : undefined;
}

function readRegistration(value: unknown): RegistrationResponseJSON | null {
  if (!isRecord(value) || value.type !== "public-key") {
    return null;
  }
  if (typeof value.id !== "string" || value.id.length > 512) {
    return null;
  }
  if (!isRecord(value.response)) {
    return null;
  }
  if (typeof value.response.clientDataJSON !== "string") {
    return null;
  }
  if (typeof value.response.attestationObject !== "string") {
    return null;
  }
  return value as unknown as RegistrationResponseJSON;
}

function readAuthentication(value: unknown): AuthenticationResponseJSON | null {
  if (!isRecord(value) || value.type !== "public-key") {
    return null;
  }
  if (typeof value.id !== "string" || value.id.length > 512) {
    return null;
  }
  if (!isRecord(value.response)) {
    return null;
  }
  if (typeof value.response.clientDataJSON !== "string") {
    return null;
  }
  if (typeof value.response.authenticatorData !== "string") {
    return null;
  }
  if (typeof value.response.signature !== "string") {
    return null;
  }
  return value as unknown as AuthenticationResponseJSON;
}

function ownedBytes(value: Uint8Array): Uint8Array<ArrayBuffer> {
  const copy = new ArrayBuffer(value.byteLength);
  const bytes = new Uint8Array(copy);
  bytes.set(value);
  return bytes;
}
