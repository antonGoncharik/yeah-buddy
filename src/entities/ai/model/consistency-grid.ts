import { proteinInGoal } from "@/entities/nutrition/@x/ai";
import type { ReviewBrief } from "./types";

export type ConsistencyKind =
  | "out"
  | "empty"
  | "food"
  | "protein"
  | "gym"
  | "both";

export interface ConsistencyCell {
  date: string;
  kind: ConsistencyKind;
  protein: number | null;
  proteinTarget: number | null;
  gym: boolean;
}

export interface ConsistencyGrid {
  weeks: ConsistencyCell[][];
  totalDays: number;
  activeDays: number;
  proteinDays: number;
  gymDays: number;
  bothDays: number;
}

const MS_PER_DAY = 86_400_000;

export function buildConsistencyGrid(
  brief: Pick<ReviewBrief, "from" | "to" | "nutrition" | "gym">,
  showGym = true,
): ConsistencyGrid {
  const fromMs = parseIsoUtc(brief.from);
  const toMs = parseIsoUtc(brief.to);
  if (fromMs == null || toMs == null || fromMs > toMs) {
    return {
      weeks: [],
      totalDays: 0,
      activeDays: 0,
      proteinDays: 0,
      gymDays: 0,
      bothDays: 0,
    };
  }

  const dayMap = new Map(brief.nutrition.days.map((day) => [day.date, day]));
  const gymDates = new Set(
    showGym
      ? brief.gym.sessions
          .filter((session) => session.status === "completed")
          .map((session) => session.date)
      : [],
  );

  // Align start to Monday (0 = Mon ... 6 = Sun)
  const startDow = mondayIndex(fromMs);
  const endDow = mondayIndex(toMs);
  const gridStartMs = fromMs - startDow * MS_PER_DAY;
  const gridEndMs = toMs + (6 - endDow) * MS_PER_DAY;

  const weeks: ConsistencyCell[][] = [];
  let totalDays = 0;
  let activeDays = 0;
  let proteinDays = 0;
  let gymDays = 0;
  let bothDays = 0;

  let currentWeek: ConsistencyCell[] = [];
  for (let ms = gridStartMs; ms <= gridEndMs; ms += MS_PER_DAY) {
    const date = formatIsoUtc(ms);
    if (ms < fromMs || ms > toMs) {
      currentWeek.push({
        date,
        kind: "out",
        protein: null,
        proteinTarget: null,
        gym: false,
      });
    } else {
      totalDays += 1;
      const day = dayMap.get(date);
      const hasFood = day != null && (day.kcal > 0 || day.protein > 0);
      const proteinHit =
        day != null &&
        (day.protein_target > 0
          ? proteinInGoal(day.protein, day.protein_target)
          : day.protein > 0);
      const gymHit = gymDates.has(date);

      let kind: ConsistencyKind = "empty";
      if (proteinHit && gymHit) {
        kind = "both";
        bothDays += 1;
        proteinDays += 1;
        gymDays += 1;
        activeDays += 1;
      } else if (gymHit) {
        kind = "gym";
        gymDays += 1;
        activeDays += 1;
      } else if (proteinHit) {
        kind = "protein";
        proteinDays += 1;
        activeDays += 1;
      } else if (hasFood) {
        kind = "food";
      }

      currentWeek.push({
        date,
        kind,
        protein: hasFood && day ? day.protein : null,
        proteinTarget:
          day && day.protein_target > 0 ? day.protein_target : null,
        gym: gymHit,
      });
    }

    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  }

  return {
    weeks,
    totalDays,
    activeDays,
    proteinDays,
    gymDays,
    bothDays,
  };
}

function parseIsoUtc(iso: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) {
    return null;
  }
  const ms = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isFinite(ms) ? ms : null;
}

function formatIsoUtc(ms: number): string {
  const date = new Date(ms);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function mondayIndex(ms: number): number {
  const dow = new Date(ms).getUTCDay();
  return dow === 0 ? 6 : dow - 1;
}
