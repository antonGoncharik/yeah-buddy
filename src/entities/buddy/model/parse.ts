import { isIsoDate } from "@/entities/day/@x/buddy";
import {
  readGrantClaim,
  readGrantHome,
  readGrantIssue,
} from "@/entities/growth/grants/@x/buddy";
import { isRecord } from "@/shared/api";
import type {
  BuddyGrantView,
  BuddyGymState,
  BuddyHome,
  BuddyTodayBoard,
} from "./types";

const GYM_STATES: readonly BuddyGymState[] = [
  "done",
  "open",
  "queued",
  "rest",
  "none",
];

function isBuddyGymState(value: string): value is BuddyGymState {
  return GYM_STATES.some((state) => state === value);
}

export function readBuddyHome(data: unknown): BuddyHome | null {
  return readGrantHome(data);
}

export function readBuddyIssue(data: unknown): {
  url: string;
  text: string;
  grant: BuddyGrantView;
} | null {
  return readGrantIssue(data);
}

export function readBuddyClaim(data: unknown): { id: string } | null {
  return readGrantClaim(data);
}

export function readBuddyBoard(data: unknown): BuddyTodayBoard | null {
  if (!isRecord(data) || !isRecord(data.board)) {
    return null;
  }
  return readBoard(data.board);
}

function readBoard(row: Record<string, unknown>): BuddyTodayBoard | null {
  if (typeof row.id !== "string" || row.id === "") {
    return null;
  }
  if (typeof row.athlete_name !== "string" || row.athlete_name.trim() === "") {
    return null;
  }
  if (typeof row.expires_at !== "string" || row.expires_at === "") {
    return null;
  }
  if (typeof row.date !== "string" || !isIsoDate(row.date)) {
    return null;
  }
  if (typeof row.food_logged !== "boolean") {
    return null;
  }
  if (typeof row.protein_ok !== "boolean") {
    return null;
  }
  if (!isRecord(row.gym) || typeof row.gym.label !== "string") {
    return null;
  }
  const state = row.gym.state;
  if (typeof state !== "string" || !isBuddyGymState(state)) {
    return null;
  }
  return {
    id: row.id,
    athlete_name: row.athlete_name.trim(),
    expires_at: row.expires_at,
    date: row.date,
    food_logged: row.food_logged,
    protein_ok: row.protein_ok,
    gym: { state, label: row.gym.label },
  };
}
