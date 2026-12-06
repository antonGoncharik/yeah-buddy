import { publicHttpOrigin } from "@/shared/lib/core";

export type PasskeyRelyingParty = {
  rpID: string;
  origins: string[];
};

export function passkeyRelyingParty(input: {
  requestUrl: string;
  configuredUrl?: string | null;
  miniAppUrl?: string | null;
  forwardedHost?: string | null;
  forwardedProto?: string | null;
}): PasskeyRelyingParty | null {
  const requestOrigin = originFromRequest(input);
  const configured =
    publicHttpOrigin(input.configuredUrl) ?? publicHttpOrigin(input.miniAppUrl);
  const chosen = configured ?? requestOrigin;
  if (!chosen) {
    return null;
  }

  const origins = new Set<string>([chosen.origin]);
  if (requestOrigin && requestOrigin.hostname === chosen.hostname) {
    origins.add(requestOrigin.origin);
  }

  return {
    rpID: chosen.hostname,
    origins: [...origins],
  };
}

export function passkeyRpNeedsHostname(rpID: string): boolean {
  if (rpID === "localhost") {
    return false;
  }
  return isIpHost(rpID);
}

function originFromRequest(input: {
  requestUrl: string;
  forwardedHost?: string | null;
  forwardedProto?: string | null;
}): URL | null {
  const forwardedHost = input.forwardedHost?.split(",")[0]?.trim();
  const forwardedProto = input.forwardedProto?.split(",")[0]?.trim();
  if (
    forwardedHost &&
    (forwardedProto === "https" || forwardedProto === "http")
  ) {
    return publicHttpOrigin(`${forwardedProto}://${forwardedHost}`);
  }

  try {
    return publicHttpOrigin(input.requestUrl);
  } catch {
    return null;
  }
}

function isIpHost(host: string): boolean {
  if (host.includes(":")) {
    return true;
  }
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
}
