import { createHmac, timingSafeEqual } from "node:crypto";
import { format, parseISO } from "date-fns";
import { formatIsoDate, isIsoDate } from "@/entities/day/@x/share";
import { pluralWorkouts } from "@/entities/workout/@x/share";
import { shareCardExpired, shareCardExpiresAt } from "./share-card-exp";

export const SUNDAY_CARD_HEADING = "14 дней";
export const SUNDAY_CARD_QUERY_LIMIT = 160;

const CARD_WIDTH = 1080;
const INK = "#241610";
const MUTED = "#7D6A60";
const PAPER = "#F4ECE3";
const SURFACE = "#FFFDF9";
const TRACK = "#EFE6DC";
const ACCENT = "#CD4918";
const GREEN = "#1F7A4D";
const LINE = "#E6DAD0";

const MAX_PROTEIN_DAYS = 14;
const MAX_GYM_SESSIONS = 42;

export interface SundayCard {
  from: string;
  to: string;
  proteinHit: number;
  proteinDays: number;
  gymSessions: number;
}

export function sundayCardFromBrief(brief: {
  from: string;
  to: string;
  coverage: string;
  nutrition: { protein_hit: number; protein_total: number };
  gym: { completed: number };
}): SundayCard | null {
  if (brief.coverage === "empty") {
    return null;
  }
  return sundayCardFromCounts({
    from: brief.from,
    to: brief.to,
    proteinHit: brief.nutrition.protein_hit,
    proteinDays: brief.nutrition.protein_total,
    gymSessions: brief.gym.completed,
  });
}

export function sundayCardFromCounts(input: {
  from: string;
  to: string;
  proteinHit: number;
  proteinDays: number;
  gymSessions: number;
}): SundayCard | null {
  if (!isIsoDate(input.from) || !isIsoDate(input.to) || input.from > input.to) {
    return null;
  }
  const span = daysBetween(input.from, input.to);
  if (span == null || span > 13) {
    return null;
  }
  if (
    !isCount(input.proteinDays, MAX_PROTEIN_DAYS) ||
    !isCount(input.proteinHit, MAX_PROTEIN_DAYS) ||
    !isCount(input.gymSessions, MAX_GYM_SESSIONS)
  ) {
    return null;
  }
  if (input.proteinHit > input.proteinDays) {
    return null;
  }
  if (input.proteinDays === 0 && input.gymSessions === 0) {
    return null;
  }
  return {
    from: input.from,
    to: input.to,
    proteinHit: input.proteinHit,
    proteinDays: input.proteinDays,
    gymSessions: input.gymSessions,
  };
}

/** What the gym chat sees. Protein days and sessions — no scale, no max. */
export function sundayCardCaption(card: SundayCard): string {
  const lines = [`${SUNDAY_CARD_HEADING} · ${rangeLabel(card.from, card.to)}`];
  if (card.proteinDays > 0) {
    lines.push(`Белок в цели ${card.proteinHit} из ${card.proteinDays}`);
  }
  lines.push(gymShareLine(card.gymSessions));
  return lines.join("\n");
}

export function encodeSundayCard(card: SundayCard, secret: string): string {
  const body = [
    "su",
    compactDate(card.from),
    compactDate(card.to),
    String(card.proteinHit),
    String(card.proteinDays),
    String(card.gymSessions),
    String(shareCardExpiresAt()),
  ].join("|");
  return `${body}|${sign(body, secret)}`;
}

export function decodeSundayCard(
  query: string,
  secret: string,
): SundayCard | null {
  const trimmed = query.trim();
  if (trimmed.length > SUNDAY_CARD_QUERY_LIMIT || !trimmed.startsWith("su|")) {
    return null;
  }
  const parts = trimmed.split("|");
  if ((parts.length !== 7 && parts.length !== 8) || parts[0] !== "su") {
    return null;
  }
  const hasExp = parts.length === 8;
  const body = parts.slice(0, hasExp ? 7 : 6).join("|");
  const signature = parts[hasExp ? 7 : 6] ?? "";
  if (!signatureOk(sign(body, secret), signature)) {
    return null;
  }
  if (hasExp) {
    const exp = Number(parts[6]);
    if (shareCardExpired(exp)) {
      return null;
    }
  }
  const from = expandDate(parts[1] ?? "");
  const to = expandDate(parts[2] ?? "");
  if (!from || !to) {
    return null;
  }
  return sundayCardFromCounts({
    from,
    to,
    proteinHit: Number(parts[3]),
    proteinDays: Number(parts[4]),
    gymSessions: Number(parts[5]),
  });
}

export function sundayCardSvg(card: SundayCard): string {
  const chunks: string[] = [];
  let y = 92;
  chunks.push(
    `<rect x="64" y="${y - 30}" width="212" height="42" rx="21" fill="${ACCENT}" opacity="0.12"/>`,
    text({
      x: 90,
      y: y - 1,
      size: 20,
      weight: 700,
      fill: ACCENT,
      value: "YEAH BUDDY",
      spacing: 2.5,
    }),
  );
  y = 192;
  chunks.push(
    text({
      x: 64,
      y,
      size: 72,
      weight: 700,
      fill: INK,
      value: SUNDAY_CARD_HEADING,
    }),
  );
  y = 246;
  chunks.push(
    text({
      x: 64,
      y,
      size: 30,
      fill: MUTED,
      value: rangeLabel(card.from, card.to),
    }),
  );
  y = 288;

  if (card.proteinDays > 0) {
    const ratio = Math.min(1, card.proteinHit / card.proteinDays);
    y = drawStat(
      chunks,
      "Белок",
      `${card.proteinHit} из ${card.proteinDays}`,
      "дней в цели",
      y,
      ratio,
    );
  }
  y = drawStat(
    chunks,
    "Зал",
    String(card.gymSessions),
    card.gymSessions <= 0 ? "Без тренировок" : pluralWorkouts(card.gymSessions),
    y,
    null,
  );

  const height = y + 64;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${height}" viewBox="0 0 ${CARD_WIDTH} ${height}">
  <rect width="${CARD_WIDTH}" height="${height}" fill="${PAPER}"/>
  <circle cx="980" cy="80" r="240" fill="${ACCENT}" opacity="0.06"/>
  ${chunks.join("\n  ")}
</svg>`;
}

export function sundayCardSize(card: SundayCard): {
  width: number;
  height: number;
} {
  const height = Number(/ height="(\d+)"/.exec(sundayCardSvg(card))?.[1]);
  return {
    width: CARD_WIDTH,
    height: Number.isFinite(height) && height > 0 ? height : CARD_WIDTH,
  };
}

function drawStat(
  chunks: string[],
  label: string,
  value: string,
  hint: string,
  y: number,
  ratio: number | null,
): number {
  const top = y + 24;
  const cardH = ratio != null ? 248 : 212;
  chunks.push(
    `<rect x="56" y="${top}" width="968" height="${cardH}" rx="36" fill="${SURFACE}" stroke="${LINE}" stroke-width="2"/>`,
    text({
      x: 100,
      y: top + 54,
      size: 22,
      weight: 700,
      fill: MUTED,
      value: label,
      spacing: 1.5,
    }),
    text({
      x: 100,
      y: top + 132,
      size: 66,
      weight: 700,
      fill: INK,
      value,
    }),
    text({
      x: 100,
      y: top + 178,
      size: 28,
      fill: MUTED,
      value: hint,
    }),
  );
  if (ratio != null) {
    const barW = ratio > 0 ? Math.max(20, Math.round(ratio * 880)) : 0;
    chunks.push(
      `<rect x="100" y="${top + 202}" width="880" height="16" rx="8" fill="${TRACK}"/>`,
    );
    if (barW > 0) {
      chunks.push(
        `<rect x="100" y="${top + 202}" width="${barW}" height="16" rx="8" fill="${ratio >= 0.7 ? GREEN : ACCENT}"/>`,
      );
    }
  }
  return top + cardH;
}

function gymShareLine(sessions: number): string {
  if (sessions <= 0) {
    return "Без тренировок";
  }
  return `${sessions} ${pluralWorkouts(sessions)}`;
}

function rangeLabel(from: string, to: string): string {
  const fromDay = Number(from.slice(8));
  const toDay = Number(to.slice(8));
  const fromMonth = monthLabel(from);
  const toMonth = monthLabel(to);
  if (from.slice(0, 7) === to.slice(0, 7)) {
    return `${fromDay}–${toDay} ${toMonth}`;
  }
  return `${fromDay} ${fromMonth} – ${toDay} ${toMonth}`;
}

function monthLabel(iso: string): string {
  return formatIsoDate(iso, "MMM").replace(".", "");
}

function text(input: {
  x: number;
  y: number;
  size: number;
  fill: string;
  value: string;
  weight?: 500 | 700;
  spacing?: number;
}): string {
  const spacing =
    input.spacing == null ? "" : ` letter-spacing="${input.spacing}"`;
  return `<text x="${input.x}" y="${input.y}" font-family="Manrope" font-size="${input.size}" font-weight="${input.weight ?? 500}" fill="${input.fill}"${spacing}>${xml(input.value)}</text>`;
}

function xml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function isCount(value: number, max: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= max;
}

function compactDate(iso: string): string {
  return iso.replaceAll("-", "");
}

function expandDate(compact: string): string | null {
  if (!/^\d{8}$/.test(compact)) {
    return null;
  }
  const iso = `${compact.slice(0, 4)}-${compact.slice(4, 6)}-${compact.slice(6, 8)}`;
  if (!isIsoDate(iso)) {
    return null;
  }
  const parsed = parseISO(iso);
  if (Number.isNaN(parsed.getTime()) || format(parsed, "yyyy-MM-dd") !== iso) {
    return null;
  }
  return iso;
}

function daysBetween(from: string, to: string): number | null {
  const start = parseISO(from).getTime();
  const end = parseISO(to).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    return null;
  }
  return Math.round((end - start) / 86_400_000);
}

function sign(body: string, secret: string): string {
  return createHmac("sha256", secret)
    .update(body)
    .digest("base64url")
    .slice(0, 12);
}

function signatureOk(expected: string, actual: string): boolean {
  const left = Buffer.from(expected);
  const right = Buffer.from(actual);
  if (left.length === 0 || left.length !== right.length) {
    return false;
  }
  return timingSafeEqual(left, right);
}
