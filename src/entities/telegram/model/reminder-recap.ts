import { reviewScoreboardSignals } from "@/entities/ai/@x/telegram";
import {
  formatKcal,
  formatMacro,
  goalStatus,
} from "@/entities/nutrition/@x/telegram";
import {
  type DayShareGym,
  dayShareGymLine,
} from "@/entities/share/@x/telegram";

const RECAP_LINES = 7;

export function weekRecapText(signals: string[]): string | null {
  const lines = reviewScoreboardSignals(signals).slice(0, RECAP_LINES);
  if (lines.length === 0) {
    return null;
  }

  return ["За 14 дней:", ...lines].join("\n");
}

export function composeReminderMessage(
  nag: string | null,
  recap: string | null,
): string | null {
  if (nag && recap) {
    return `${nag}\n\n${recap}`;
  }

  return nag ?? recap;
}

const GRAM_GAP = 0.5;

export function reminderDayCard(input: {
  protein: number;
  fat?: number;
  carbs?: number;
  kcal: number;
  targetProtein: number;
  targetFat?: number;
  targetCarbs?: number;
  targetKcal?: number;
  gym: DayShareGym;
  gymName?: string | null;
  nextName?: string | null;
}): string {
  const logged = dayWasLogged(input);
  const lines = [
    gramsLine("Белок", "protein", input.protein, input.targetProtein, logged),
  ];
  if (logged) {
    pushMacro(lines, "Жир", "fat", input.fat ?? 0, input.targetFat ?? 0);
    pushMacro(
      lines,
      "Углеводы",
      "carbs",
      input.carbs ?? 0,
      input.targetCarbs ?? 0,
    );
  }
  lines.push(kcalLine(input.kcal, input.targetKcal ?? 0, logged));
  lines.push(gymLine(input.gym, input.gymName, input.nextName));
  return lines.join("\n");
}

function dayWasLogged(input: {
  protein: number;
  fat?: number;
  carbs?: number;
  kcal: number;
}): boolean {
  return (
    input.protein > GRAM_GAP ||
    (input.fat ?? 0) > GRAM_GAP ||
    (input.carbs ?? 0) > GRAM_GAP ||
    input.kcal >= 1
  );
}

function pushMacro(
  lines: string[],
  label: string,
  metric: "fat" | "carbs",
  fact: number,
  target: number,
): void {
  if (target <= 0 && fact <= GRAM_GAP) {
    return;
  }
  lines.push(gramsLine(label, metric, fact, target, true));
}

function gramsLine(
  label: string,
  metric: "protein" | "fat" | "carbs",
  fact: number,
  target: number,
  showGap: boolean,
): string {
  if (target <= 0) {
    return `${label} ${formatMacro(fact)} г`;
  }
  const base = `${label} ${formatMacro(fact)} из ${formatMacro(target)} г`;
  if (!showGap) {
    return base;
  }
  const status = goalStatus(fact, target, metric);
  if (status === "ok" || status === "none") {
    return base;
  }
  const delta = fact - target;
  if (status === "over") {
    return `${base} · +${formatMacro(delta)}`;
  }
  return `${base} · ещё ${formatMacro(Math.max(0, -delta))}`;
}

function kcalLine(fact: number, target: number, showGap: boolean): string {
  const factText = formatKcal(fact);
  if (target <= 0) {
    return `${factText} ккал`;
  }
  const base = `${factText} из ${formatKcal(target)} ккал`;
  if (!showGap) {
    return base;
  }
  const status = goalStatus(fact, target, "kcal");
  if (status === "ok" || status === "none") {
    return base;
  }
  const delta = Math.round(fact) - Math.round(target);
  if (status === "over") {
    return `${base} · +${formatKcal(Math.max(0, delta))}`;
  }
  return `${base} · ещё ${formatKcal(Math.max(0, -delta))}`;
}

function gymLine(
  gym: DayShareGym,
  gymName: string | null | undefined,
  nextName: string | null | undefined,
): string {
  let line = dayShareGymLine(gym);
  if (gym === "gym" && gymName) {
    line = `${line} «${gymName}»`;
  }
  if (gym !== "none" && nextName) {
    line = `${line} · дальше «${nextName}»`;
  }
  return line;
}

/** Evening chat text: nag, optional Sunday recap, then today's numbers. */
export function composeEveningMessage(
  nag: string | null,
  recap: string | null,
  dayCard: string,
  macroGapLine?: string | null,
): string {
  const card =
    macroGapLine && macroGapLine.trim() !== ""
      ? `${dayCard}\n${macroGapLine}`
      : dayCard;
  const text = composeReminderMessage(nag, recap);
  if (text) {
    return `${text}\n\n${card}`;
  }
  return card;
}
