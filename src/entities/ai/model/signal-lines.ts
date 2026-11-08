import type { FoodShare } from "@/entities/day/@x/ai";
import type { DayHistoryRow } from "@/entities/nutrition/@x/ai";
import type {
  CurrentMacroState,
  PeakRecord,
  WeekTonnage,
} from "@/entities/workout/@x/ai";
import { gymSignalLines } from "./signal-gym";
import { maxesSignalLines } from "./signal-maxes";
import { nutritionSignalLines } from "./signal-nutrition";
import type {
  ReviewAverages,
  ReviewEnergy,
  ReviewMaxRow,
  ReviewWeight,
} from "./types";

export function buildSignals(input: {
  days: DayHistoryRow[];
  from?: string;
  to?: string;
  windowDays?: number;
  rest: ReviewAverages | null;
  training: ReviewAverages | null;
  proteinHit: number;
  proteinTotal: number;
  kcalHit: number;
  kcalTotal: number;
  weight: ReviewWeight;
  energy?: ReviewEnergy | null;
  foods: FoodShare[];
  gym: {
    completed: number;
    skipped: number;
    planHit: number;
    planTotal: number;
    asPlanned?: number;
    templates: Array<{ name: string; count: number }>;
    weak: string[];
    feels?: { easy: number; close: number; miss: number };
    perWeek?: number | null;
    circleSize?: number;
    records?: PeakRecord[];
    tonnageWeeks?: WeekTonnage[];
    rateHalves?: { first: number; second: number } | null;
    gapDays?: number | null;
  };
  phase: CurrentMacroState;
  maxes: { grown: ReviewMaxRow[]; stalled: ReviewMaxRow[] };
  categories?: Array<{ name: string; percent: number }>;
  avgPercent?: number | null;
  avgRelativePercent?: number | null;
  muscleLines?: string[];
}): string[] {
  return [
    ...nutritionSignalLines(input),
    ...gymSignalLines(input),
    ...maxesSignalLines(input),
    ...(input.muscleLines ?? []),
  ];
}

export function reviewScoreboardSignals(signals: string[]): string[] {
  return signals.filter((line) => isScoreboardSignal(line));
}

export function reviewDetailSignals(signals: string[]): string[] {
  return signals.filter((line) => !isScoreboardSignal(line));
}

function isScoreboardSignal(line: string): boolean {
  if (
    line.startsWith("Белок в цели") ||
    line.startsWith("Жир в цели") ||
    line.startsWith("Углеводы в цели") ||
    line.startsWith("Калории около цели") ||
    line.startsWith("Вес ") ||
    line.startsWith("Зал:") ||
    line.startsWith("К весу тела") ||
    line.startsWith("По группам:")
  ) {
    return true;
  }
  if (
    line.startsWith("Частота:") ||
    line.startsWith("Тоннаж по неделям:") ||
    line.startsWith("Тоннаж за неделю:") ||
    line.startsWith("Рекорды:") ||
    line.startsWith("Как прошло:") ||
    line.startsWith("Дыра в зале:")
  ) {
    return true;
  }
  return line.startsWith("Белок ") && line.includes("г/кг при цели");
}
