import {
  DIARY_RANGES,
  type DiaryRange,
  isDiaryRange,
  shiftIsoDate,
} from "@/entities/day/@x/ai";

export const REVIEW_RANGES = DIARY_RANGES;

export type ReviewRange = DiaryRange;

export function isReviewRange(value: unknown): value is ReviewRange {
  return typeof value === "number" && isDiaryRange(value);
}

export function reviewWindow(
  todayIso: string,
  days: ReviewRange,
): { start: string; end: string } {
  return {
    start: shiftIsoDate(todayIso, 1 - days),
    end: todayIso,
  };
}
