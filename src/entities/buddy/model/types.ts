import type { GrantHome, GrantView } from "@/entities/growth/grants/@x/buddy";

export type BuddyGymState = "done" | "open" | "queued" | "rest" | "none";

export interface BuddyTodayBoard {
  id: string;
  athlete_name: string;
  expires_at: string;
  date: string;
  food_logged: boolean;
  protein_ok: boolean;
  gym: {
    state: BuddyGymState;
    label: string;
  };
}

export type BuddyGrantView = GrantView;
export type BuddyHome = GrantHome;
