import { shiftIsoDate } from "@/entities/day/@x/food";
import { formatGrams } from "@/entities/nutrition/@x/food";

export interface PortionLog {
  date: string;
  grams: number;
}

export interface PortionChip {
  grams: number;
  label: string;
}

function sameGrams(left: number, right: number): boolean {
  return Math.round(left * 10) === Math.round(right * 10);
}

function gramsLabel(prefix: string, grams: number): string {
  return `${prefix} · ${formatGrams(grams)} г`;
}

/** Two or three chips from this food's own log: usual, last time, a named piece. */
export function portionChips(input: {
  logs: readonly PortionLog[];
  today: string;
  pieceGrams?: number | null;
  pieceLabel?: string | null;
}): PortionChip[] {
  const logs = input.logs.filter(
    (log) => log.grams > 0 && log.date <= input.today,
  );
  const chips: PortionChip[] = [];
  const counts = new Map<
    number,
    { grams: number; count: number; date: string }
  >();
  for (const log of logs) {
    const key = Math.round(log.grams * 10);
    const current = counts.get(key);
    if (!current) {
      counts.set(key, { grams: log.grams, count: 1, date: log.date });
      continue;
    }
    current.count += 1;
    if (log.date > current.date) {
      current.date = log.date;
      current.grams = log.grams;
    }
  }

  const usual = [...counts.values()].sort((left, right) => {
    if (right.count !== left.count) {
      return right.count - left.count;
    }
    return right.date.localeCompare(left.date);
  })[0];
  if (usual && usual.count >= 2) {
    chips.push({
      grams: usual.grams,
      label: gramsLabel("Как обычно", usual.grams),
    });
  }

  const latest = [...logs].sort((left, right) =>
    right.date.localeCompare(left.date),
  )[0];
  if (latest && !chips.some((chip) => sameGrams(chip.grams, latest.grams))) {
    const yesterday = shiftIsoDate(input.today, -1);
    const when =
      latest.date === input.today
        ? "Сегодня"
        : latest.date === yesterday
          ? "Вчера"
          : "Прошлый раз";
    chips.push({
      grams: latest.grams,
      label: gramsLabel(when, latest.grams),
    });
  }

  const piece = namedPiece(input.pieceLabel);
  if (
    input.pieceGrams != null &&
    input.pieceGrams > 0 &&
    piece != null &&
    chips.length < 3 &&
    !chips.some((chip) => sameGrams(chip.grams, input.pieceGrams ?? 0))
  ) {
    chips.push({
      grams: input.pieceGrams,
      label: gramsLabel(piece, input.pieceGrams),
    });
  }

  return chips.slice(0, 3);
}

/** A piece chip is a name («1 шт», «ломтик»), not a second copy of the grams. */
function namedPiece(label: string | null | undefined): string | null {
  const piece = label?.trim() ?? "";
  if (piece === "" || /^\d+(?:[.,]\d+)?\s*(?:г|гр|мл)\.?$/i.test(piece)) {
    return null;
  }
  return piece;
}

const MAX_LOGGED_GRAMS = 999_999.99;

function roundLoggedGrams(value: number): number {
  return Math.round(value * 100) / 100;
}

/** How many named pieces fit `grams`, when the fit is exact. */
export function namedPieceCount(
  grams: number,
  pieceGrams: number | null | undefined,
  pieceLabel: string | null | undefined,
): number | null {
  if (namedPiece(pieceLabel) == null) {
    return null;
  }
  if (
    pieceGrams == null ||
    !(pieceGrams > 0) ||
    !Number.isFinite(pieceGrams) ||
    !(grams > 0) ||
    !Number.isFinite(grams)
  ) {
    return null;
  }
  const count = Math.round(grams / pieceGrams);
  if (count < 1 || !sameGrams(count * pieceGrams, grams)) {
    return null;
  }
  return count;
}

/**
 * Grams after adding or removing one named piece.
 * `0` means the line is empty. Null keeps the gram chip.
 */
export function gramsAfterPieceStep(
  grams: number,
  pieceGrams: number | null | undefined,
  pieceLabel: string | null | undefined,
  direction: -1 | 1,
): number | null {
  const count = namedPieceCount(grams, pieceGrams, pieceLabel);
  if (count == null || pieceGrams == null) {
    return null;
  }
  const nextCount = count + direction;
  if (nextCount <= 0) {
    return 0;
  }
  const next = roundLoggedGrams(nextCount * pieceGrams);
  if (!(next > 0) || next > MAX_LOGGED_GRAMS) {
    return null;
  }
  return next;
}
