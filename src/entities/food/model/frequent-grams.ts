import { QUICK_GRAMS } from "@/entities/nutrition/@x/food";

export interface GramUsageLog {
  date: string;
  grams: number;
}

export interface QuickGramOption {
  grams: number;
  frequent: boolean;
}

const DEFAULT_HALF_LIFE_DAYS = 21;
const MIN_GRAMS = 1;
const MAX_GRAMS = 5000;
const DAY_MS = 86_400_000;

function normalizeGrams(value: number): number | null {
  if (!Number.isFinite(value) || value < MIN_GRAMS || value > MAX_GRAMS) {
    return null;
  }
  const rounded = Math.round(value * 10) / 10;
  return Math.abs(rounded - Math.round(rounded)) < 0.05
    ? Math.round(rounded)
    : rounded;
}

function gramKey(value: number): number {
  return Math.round(value * 10);
}

function daysBetween(fromIso: string, toIso: string): number {
  const from = Date.parse(`${fromIso.slice(0, 10)}T00:00:00Z`);
  const to = Date.parse(`${toIso.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(from) || !Number.isFinite(to)) {
    return 0;
  }
  return Math.max(0, Math.round((to - from) / DAY_MS));
}

/**
 * Ranks gram weights by recency-weighted frequency so habitual portions
 * float to the front while older one-offs naturally decay.
 */
export function rankFrequentGrams(
  logs: readonly GramUsageLog[],
  today: string,
  options: {
    minCount?: number;
    limit?: number;
    halfLifeDays?: number;
  } = {},
): number[] {
  const minCount = options.minCount ?? 2;
  const limit = options.limit ?? 6;
  const halfLifeDays = options.halfLifeDays ?? DEFAULT_HALF_LIFE_DAYS;
  if (limit <= 0) {
    return [];
  }

  const buckets = new Map<
    number,
    { grams: number; count: number; score: number; latestDate: string }
  >();

  for (const log of logs) {
    if (!log.date || log.date > today) {
      continue;
    }
    const grams = normalizeGrams(log.grams);
    if (grams == null) {
      continue;
    }
    const ageDays = daysBetween(log.date, today);
    const weight = 0.5 ** (ageDays / halfLifeDays);
    const key = gramKey(grams);
    const current = buckets.get(key);
    if (!current) {
      buckets.set(key, {
        grams,
        count: 1,
        score: weight,
        latestDate: log.date,
      });
      continue;
    }
    current.count += 1;
    current.score += weight;
    if (log.date > current.latestDate) {
      current.latestDate = log.date;
    }
  }

  return [...buckets.values()]
    .filter((bucket) => bucket.count >= minCount)
    .sort((left, right) => {
      if (Math.abs(right.score - left.score) > 1e-6) {
        return right.score - left.score;
      }
      if (right.count !== left.count) {
        return right.count - left.count;
      }
      if (right.latestDate !== left.latestDate) {
        return right.latestDate.localeCompare(left.latestDate);
      }
      return left.grams - right.grams;
    })
    .slice(0, limit)
    .map((bucket) => bucket.grams);
}

/**
 * Builds the quick-gram button list: per-food frequent grams first, then
 * overall frequent grams, then standard fallback weights without duplicates.
 */
export function buildQuickGramButtons(input: {
  foodGrams?: readonly number[];
  userGrams?: readonly number[];
  fallback?: readonly number[];
  maxFrequent?: number;
  total?: number;
}): QuickGramOption[] {
  const fallback = input.fallback ?? QUICK_GRAMS;
  const total = input.total ?? 8;
  const maxFrequent = Math.min(input.maxFrequent ?? 4, total);
  const seen = new Set<number>();
  const result: QuickGramOption[] = [];

  function push(value: number, frequent: boolean): boolean {
    const normalized = normalizeGrams(value);
    if (normalized == null) {
      return false;
    }
    const key = gramKey(normalized);
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    result.push({ grams: normalized, frequent });
    return true;
  }

  const maxFood = Math.min(3, maxFrequent);
  let foodAdded = 0;
  for (const value of input.foodGrams ?? []) {
    if (foodAdded >= maxFood || result.length >= maxFrequent) {
      break;
    }
    if (push(value, true)) {
      foodAdded += 1;
    }
  }

  for (const value of input.userGrams ?? []) {
    if (result.length >= maxFrequent) {
      break;
    }
    push(value, true);
  }

  for (const value of fallback) {
    if (result.length >= total) {
      break;
    }
    push(value, false);
  }

  return result;
}
