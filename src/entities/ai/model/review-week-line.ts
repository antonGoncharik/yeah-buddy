import {
  formatBodyWeight,
  formatSignedBodyWeight,
  shiftIsoDate,
} from "@/entities/day/@x/ai";
import { formatG } from "./format";

const WEEK_DAYS = 7;

export function reviewRecentWeekLine(input: {
  to: string;
  days: ReadonlyArray<{
    date: string;
    protein: number;
    weight: number | null;
  }>;
  sessions: ReadonlyArray<{ date: string; status: string }>;
  gym?: boolean;
}): string | null {
  const start = shiftIsoDate(input.to, -(WEEK_DAYS - 1));
  const inWeek = (date: string) => date >= start && date <= input.to;
  const days = input.days.filter((day) => inWeek(day.date));
  const proteinDays = days.filter((day) => day.protein > 0);
  const weights = days
    .filter(
      (day): day is { date: string; protein: number; weight: number } =>
        day.weight != null && day.weight > 0,
    )
    .sort((left, right) => left.date.localeCompare(right.date));
  const workouts = input.sessions.filter(
    (session) => session.status === "completed" && inWeek(session.date),
  );

  const parts: string[] = [];
  if (proteinDays.length > 0) {
    const total = proteinDays.reduce((sum, day) => sum + day.protein, 0);
    parts.push(`белок ${formatG(total / proteinDays.length)} г`);
  }
  if (weights.length >= 2) {
    const first = weights[0];
    const last = weights[weights.length - 1];
    if (first && last) {
      parts.push(
        `вес ${formatSignedBodyWeight(last.weight - first.weight)} кг`,
      );
    }
  } else if (weights.length === 1 && weights[0]) {
    parts.push(`вес ${formatBodyWeight(weights[0].weight)} кг`);
  }
  if (input.gym !== false && workouts.length > 0) {
    parts.push(`зал ${workouts.length}`);
  }
  if (parts.length === 0) {
    return null;
  }
  return `7 дней: ${parts.join(", ")}`;
}
