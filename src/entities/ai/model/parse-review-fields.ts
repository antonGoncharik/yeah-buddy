import { isMealType, type Macros } from "@/entities/nutrition/@x/ai";
import { isRecord } from "@/shared/api";
import type {
  ReviewAverages,
  ReviewBrief,
  ReviewDayRow,
  ReviewMaxRow,
  ReviewRecord,
  ReviewSessionRow,
  ReviewWeekTonnage,
} from "./types";

export function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((item): item is string => typeof item === "string");
}

export function toNumber(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function toNullableNumber(value: unknown): number | null {
  if (value == null || value === "") {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function toCoverage(value: unknown): "empty" | "thin" | "ok" {
  if (value === "empty" || value === "thin" || value === "ok") {
    return value;
  }

  return "ok";
}

export function parseNamedCount(
  row: Record<string, unknown>,
): { name: string; count: number } | null {
  if (typeof row.name !== "string") {
    return null;
  }

  return { name: row.name, count: toNumber(row.count) };
}

export function parseGymNote(
  row: Record<string, unknown>,
): { date: string; name: string; note: string } | null {
  if (typeof row.date !== "string" || typeof row.note !== "string") {
    return null;
  }

  return {
    date: row.date,
    name: String(row.name ?? ""),
    note: row.note,
  };
}

export function parseSessionRow(
  row: Record<string, unknown>,
): ReviewSessionRow | null {
  if (typeof row.date !== "string") {
    return null;
  }

  const status = row.status === "skipped" ? "skipped" : "completed";
  const kind = row.kind === "static" ? "static" : "dynamic";

  return {
    date: row.date,
    name: String(row.name ?? ""),
    kind,
    status,
    plan_hit: toNumber(row.plan_hit),
    plan_total: toNumber(row.plan_total),
    as_planned: row.as_planned === true,
    note: typeof row.note === "string" ? row.note : null,
    feel:
      row.feel === "easy" || row.feel === "close" || row.feel === "miss"
        ? row.feel
        : null,
    work:
      typeof row.work === "string" && row.work.trim() !== "" ? row.work : null,
  };
}

export function parseMaxRow(row: Record<string, unknown>): ReviewMaxRow | null {
  if (typeof row.name !== "string") {
    return null;
  }

  return {
    name: row.name,
    category: typeof row.category === "string" ? row.category : null,
    percent: toNullableNumber(row.percent),
    relative_percent: toNullableNumber(row.relative_percent),
    delta: toNullableNumber(row.delta),
    start: toNullableNumber(row.start),
    current: toNullableNumber(row.current),
    start_relative: toNullableNumber(row.start_relative),
    current_relative: toNullableNumber(row.current_relative),
    tonnage_percent: toNullableNumber(row.tonnage_percent),
  };
}

export function parseNamedPercent(
  row: Record<string, unknown>,
): { name: string; percent: number } | null {
  if (typeof row.name !== "string") {
    return null;
  }

  return { name: row.name, percent: toNumber(row.percent) };
}

export function parseLastRecap(
  value: unknown,
): ReviewBrief["maxes"]["last_recap"] {
  if (!isRecord(value)) {
    return null;
  }

  return {
    from: String(value.from ?? ""),
    to: String(value.to ?? ""),
    avg_percent: toNullableNumber(value.avg_percent),
    grown: toNumber(value.grown),
  };
}

export function parseRecord(row: Record<string, unknown>): ReviewRecord | null {
  if (typeof row.name !== "string" || typeof row.date !== "string") {
    return null;
  }

  const weight = toNullableNumber(row.weight);
  const previous = toNullableNumber(row.previous);
  if (weight == null || previous == null) {
    return null;
  }

  return { name: row.name, date: row.date, weight, previous };
}

export function parseWeekTonnage(
  row: Record<string, unknown>,
): ReviewWeekTonnage | null {
  if (typeof row.start !== "string") {
    return null;
  }

  const tonnage = toNullableNumber(row.tonnage);
  if (tonnage == null || tonnage <= 0) {
    return null;
  }

  return { start: row.start, tonnage };
}

export function parseRateHalves(
  value: unknown,
): { first: number; second: number } | null {
  if (!isRecord(value)) {
    return null;
  }

  const first = toNullableNumber(value.first);
  const second = toNullableNumber(value.second);
  if (first == null || second == null) {
    return null;
  }

  return { first, second };
}

export function parseFeels(value: unknown): {
  easy: number;
  close: number;
  miss: number;
} {
  if (!isRecord(value)) {
    return { easy: 0, close: 0, miss: 0 };
  }

  return {
    easy: toNumber(value.easy),
    close: toNumber(value.close),
    miss: toNumber(value.miss),
  };
}

export function parseHalves(
  value: unknown,
): { first: ReviewAverages; second: ReviewAverages } | null {
  if (!isRecord(value)) {
    return null;
  }

  const first = parseAverages(value.first);
  const second = parseAverages(value.second);
  if (!first || !second) {
    return null;
  }

  return { first, second };
}

export function parseAverages(value: unknown): ReviewAverages | null {
  if (!isRecord(value)) {
    return null;
  }

  return {
    count: toNumber(value.count),
    fact: parseMacros(value.fact),
    target: parseMacros(value.target),
  };
}

function parseMacros(value: unknown): Macros {
  if (!isRecord(value)) {
    return { protein: 0, fat: 0, carbs: 0, kcal: 0 };
  }

  return {
    protein: toNumber(value.protein),
    fat: toNumber(value.fat),
    carbs: toNumber(value.carbs),
    kcal: toNumber(value.kcal),
  };
}

export function parseDayRow(row: Record<string, unknown>): ReviewDayRow | null {
  if (typeof row.date !== "string") {
    return null;
  }

  return {
    date: row.date,
    training: row.training === true,
    protein: toNumber(row.protein),
    protein_target: toNumber(row.protein_target),
    fat: toNumber(row.fat),
    fat_target: toNumber(row.fat_target),
    carbs: toNumber(row.carbs),
    carbs_target: toNumber(row.carbs_target),
    kcal: toNumber(row.kcal),
    kcal_target: toNumber(row.kcal_target),
    weight: toNullableNumber(row.weight),
    waist: toNullableNumber(row.waist),
  };
}

export function parseMeasure(
  value: unknown,
): ReviewBrief["nutrition"]["waist"] {
  if (!isRecord(value)) {
    return null;
  }

  const logged = toNumber(value.logged);
  if (logged <= 0) {
    return null;
  }

  return {
    logged,
    start: toNullableNumber(value.start),
    end: toNullableNumber(value.end),
    delta: toNullableNumber(value.delta),
  };
}

export function parseEnergy(
  value: unknown,
): ReviewBrief["nutrition"]["energy"] {
  if (!isRecord(value)) {
    return null;
  }

  const kcal = toNumber(value.kcal);
  const intake = toNumber(value.intake);
  const span = toNumber(value.span);
  const logged = toNumber(value.logged);
  if (kcal <= 0 || intake <= 0 || span < 7 || logged < 1) {
    return null;
  }

  const target = toNullableNumber(value.target);
  return {
    kcal,
    intake,
    target: target != null && target > 0 ? target : null,
    delta: toNumber(value.delta),
    span,
    logged,
  };
}

export function parseWeight(
  value: unknown,
): ReviewBrief["nutrition"]["weight"] {
  if (!isRecord(value)) {
    return {
      logged: 0,
      start: null,
      end: null,
      delta: null,
      protein_per_kg: null,
      protein_per_kg_target: null,
    };
  }

  return {
    logged: toNumber(value.logged),
    start: toNullableNumber(value.start),
    end: toNullableNumber(value.end),
    delta: toNullableNumber(value.delta),
    protein_per_kg: toNullableNumber(value.protein_per_kg),
    protein_per_kg_target: toNullableNumber(value.protein_per_kg_target),
  };
}

export function parseFoodShare(
  row: Record<string, unknown>,
): ReviewBrief["nutrition"]["foods"][number] | null {
  if (typeof row.name !== "string") {
    return null;
  }

  return {
    name: row.name,
    protein: toNumber(row.protein),
    fat: toNumber(row.fat),
    carbs: toNumber(row.carbs),
    kcal: toNumber(row.kcal),
    grams: toNumber(row.grams),
  };
}

export function parseMealPlate(
  row: Record<string, unknown>,
): ReviewBrief["nutrition"]["meals_rest"][number] | null {
  if (!isMealType(row.meal)) {
    return null;
  }
  return {
    meal: row.meal,
    protein: toNumber(row.protein),
    fat: toNumber(row.fat),
    carbs: toNumber(row.carbs),
    kcal: toNumber(row.kcal),
  };
}
