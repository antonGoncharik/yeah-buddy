import { isRecord } from "@/shared/api";

import type {
  GrantAthleteView,
  GrantHome,
  GrantView,
  IssuedGrantLink,
} from "./view";

export function readGrantHome(data: unknown): GrantHome | null {
  if (!isRecord(data)) {
    return null;
  }

  const outgoing = readGrantList(data.outgoing);
  const athletes = readAthleteList(data.athletes);
  if (!outgoing || !athletes) {
    return null;
  }

  return { outgoing, athletes };
}

export function readGrantIssue(data: unknown): IssuedGrantLink | null {
  if (!isRecord(data) || typeof data.url !== "string") {
    return null;
  }

  const url = data.url.trim();
  const grant = readGrant(data.grant);
  if (url === "" || !grant) {
    return null;
  }

  return {
    url,
    text: typeof data.text === "string" ? data.text : "",
    grant,
  };
}

export function readGrantClaim(data: unknown): { id: string } | null {
  if (!isRecord(data) || typeof data.id !== "string" || data.id === "") {
    return null;
  }

  return { id: data.id };
}

function readGrantList(value: unknown): GrantView[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const grants: GrantView[] = [];
  for (const item of value) {
    const grant = readGrant(item);
    if (!grant) {
      return null;
    }
    grants.push(grant);
  }
  return grants;
}

function readGrant(value: unknown): GrantView | null {
  if (!isRecord(value) || typeof value.id !== "string" || value.id === "") {
    return null;
  }
  if (typeof value.expires_at !== "string" || value.expires_at === "") {
    return null;
  }
  if (typeof value.claimed !== "boolean") {
    return null;
  }

  return {
    id: value.id,
    expires_at: value.expires_at,
    claimed: value.claimed,
    person: typeof value.person === "string" ? value.person : null,
  };
}

function readAthleteList(value: unknown): GrantAthleteView[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const athletes: GrantAthleteView[] = [];
  for (const item of value) {
    if (!isRecord(item) || typeof item.id !== "string" || item.id === "") {
      return null;
    }
    if (
      typeof item.expires_at !== "string" ||
      typeof item.person !== "string"
    ) {
      return null;
    }
    if (item.person.trim() === "") {
      return null;
    }
    athletes.push({
      id: item.id,
      expires_at: item.expires_at,
      person: item.person,
    });
  }
  return athletes;
}
