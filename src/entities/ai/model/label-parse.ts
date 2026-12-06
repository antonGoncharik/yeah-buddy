import { FOOD_STATES } from "@/entities/food/@x/ai";
import type { FoodState } from "@/entities/nutrition/@x/ai";
import { isRecord } from "@/shared/api";
import type { FoodLabelDraft, FoodLabelResult } from "./label-types";
import { parseRemaining } from "./parse-review";

const MAX_NAME_CHARS = 80;
const MAX_MACRO_PER_100 = 100;
const MAX_MACRO_SUM_PER_100 = 105;
const MAX_KCAL_PER_100 = 1000;
const MAX_PORTION_G = 5000;

export function parseFoodLabelPayload(payload: unknown): FoodLabelDraft | null {
  if (!isRecord(payload)) {
    return null;
  }

  if (payload.found === false) {
    return null;
  }

  const protein = readMacro(payload.protein_per_100);
  const fat = readMacro(payload.fat_per_100);
  const carbs = readMacro(payload.carbs_per_100);
  if (protein == null || fat == null || carbs == null) {
    return null;
  }
  if (protein + fat + carbs > MAX_MACRO_SUM_PER_100) {
    return null;
  }

  return {
    name: readName(payload.name),
    protein_per_100: protein,
    fat_per_100: fat,
    carbs_per_100: carbs,
    kcal_per_100: readKcal(payload.kcal_per_100),
    state: readState(payload.state),
    portion_g: readPortion(payload.portion_g),
  };
}

export function parseFoodLabelResult(payload: unknown): FoodLabelResult | null {
  if (!isRecord(payload)) {
    return null;
  }
  const draft = parseFoodLabelPayload(payload);
  if (!draft) {
    return null;
  }
  return {
    ...draft,
    remaining: parseRemaining(payload.remaining),
  };
}

export function formatLabelMacro(value: number): string {
  const rounded = round1(value);
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

function readMacro(value: unknown): number | null {
  const num = readNumber(value);
  if (num == null || num < 0 || num > MAX_MACRO_PER_100) {
    return null;
  }
  return round1(num);
}

function readKcal(value: unknown): number | null {
  const num = readNumber(value);
  if (num == null || num < 0 || num > MAX_KCAL_PER_100) {
    return null;
  }
  return Math.round(num);
}

function readPortion(value: unknown): number | null {
  const num = readNumber(value);
  if (num == null || num < 1 || num > MAX_PORTION_G) {
    return null;
  }
  return Math.round(num);
}

function readName(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const cleaned = value.replace(/\s+/g, " ").trim();
  if (cleaned === "") {
    return null;
  }
  return cleaned.slice(0, MAX_NAME_CHARS);
}

function readState(value: unknown): FoodState | null {
  if (typeof value !== "string") {
    return null;
  }
  return (FOOD_STATES as readonly string[]).includes(value)
    ? (value as FoodState)
    : null;
}

function readNumber(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "string") {
    const normalized = value.trim().replace(",", ".");
    if (normalized === "") {
      return null;
    }
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}
