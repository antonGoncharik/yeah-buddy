import { createHmac, timingSafeEqual } from "node:crypto";
import { isIsoDate } from "@/entities/day/@x/share";
import type { MuscleSnapshot } from "@/entities/workout/@x/share";
import { MUSCLE_LABELS } from "@/entities/workout/@x/share";
import { shareCardExpired, shareCardExpiresAt } from "./share-card-exp";
import { MUSCLE_WEEK_CARD_TITLE } from "./share-progress-copy";

export {
  MUSCLE_WEEK_CARD_BUTTON,
  MUSCLE_WEEK_CARD_TITLE,
} from "./share-progress-copy";
export const MUSCLE_WEEK_CARD_EMPTY =
  "Нужна хотя бы одна тренировка за 7 дней.";

export type MuscleWeekRow = {
  label: string;
  sets_per_week: number;
};

export type MuscleWeekCard = {
  from: string;
  to: string;
  rows: MuscleWeekRow[];
  sessions: number;
};

export function buildMuscleWeekCard(
  snapshot: MuscleSnapshot,
): MuscleWeekCard | null {
  if (!isIsoDate(snapshot.since) || !isIsoDate(snapshot.until)) {
    return null;
  }
  if (snapshot.completed_sessions <= 0) {
    return null;
  }
  const rows = snapshot.muscles
    .filter((item) => item.sets > 0)
    .sort((left, right) => right.sets_per_week - left.sets_per_week)
    .slice(0, 6)
    .map((item) => ({
      label: MUSCLE_LABELS[item.id],
      sets_per_week: item.sets_per_week,
    }));
  if (rows.length === 0) {
    return null;
  }
  return {
    from: snapshot.since,
    to: snapshot.until,
    rows,
    sessions: snapshot.completed_sessions,
  };
}

export function muscleWeekCardCaption(card: MuscleWeekCard): string {
  return `${MUSCLE_WEEK_CARD_TITLE} · ${card.from} — ${card.to}`;
}

export function muscleWeekCardPhotoUrl(origin: string, query: string): string {
  return `${origin}/api/share/card?q=${encodeURIComponent(query)}`;
}

export function encodeMuscleWeekCard(
  card: MuscleWeekCard,
  secret: string,
): string {
  const body = [
    "mw",
    compactDate(card.from),
    compactDate(card.to),
    String(card.sessions),
    card.rows
      .map((row) => `${row.label}:${formatShareNumber(row.sets_per_week)}`)
      .join("|"),
    String(shareCardExpiresAt()),
  ].join(".");
  const sig = sign(body, secret);
  return `${body}.${sig}`;
}

export function decodeMuscleWeekCard(
  query: string,
  secret: string,
): MuscleWeekCard | null {
  const trimmed = query.trim();
  const lastDot = trimmed.lastIndexOf(".");
  if (lastDot <= 0) {
    return null;
  }
  const body = trimmed.slice(0, lastDot);
  const sig = trimmed.slice(lastDot + 1);
  if (!signatureOk(sign(body, secret), sig)) {
    return null;
  }
  const parts = body.split(".");
  if (parts[0] !== "mw" || parts.length < 5) {
    return null;
  }
  const hasExp = parts.length >= 6;
  if (hasExp) {
    const exp = Number(parts[parts.length - 1]);
    if (shareCardExpired(exp)) {
      return null;
    }
  }
  const from = expandCompactDate(parts[1]);
  const to = expandCompactDate(parts[2]);
  const sessions = Number.parseInt(parts[3] ?? "", 10);
  if (!from || !to || !Number.isFinite(sessions)) {
    return null;
  }
  const rows: MuscleWeekRow[] = [];
  for (const chunk of (parts[4] ?? "").split("|")) {
    if (chunk === "") {
      continue;
    }
    const colon = chunk.lastIndexOf(":");
    if (colon <= 0) {
      continue;
    }
    const label = chunk.slice(0, colon);
    const sets = Number.parseFloat(chunk.slice(colon + 1));
    if (!Number.isFinite(sets)) {
      continue;
    }
    rows.push({ label, sets_per_week: sets });
  }
  if (rows.length === 0) {
    return null;
  }
  return { from, to, rows, sessions };
}

export function muscleWeekCardSvg(card: MuscleWeekCard): string {
  const width = 1080;
  const height = 1350;
  const lines: string[] = [];

  lines.push(
    `<rect x="64" y="68" width="212" height="42" rx="21" fill="#CD4918" opacity="0.12"/>`,
    `<text x="90" y="97" font-family="Manrope" font-size="20" font-weight="700" letter-spacing="2.5" fill="#CD4918">YEAH BUDDY</text>`,
    `<text x="64" y="192" font-family="Manrope" font-size="64" font-weight="700" fill="#241610">${escapeXml(MUSCLE_WEEK_CARD_TITLE)}</text>`,
    `<text x="64" y="246" font-family="Manrope" font-size="28" font-weight="500" fill="#7D6A60">${escapeXml(card.from)} — ${escapeXml(card.to)} · ${card.sessions} трен.</text>`,
  );

  const panelTop = 296;
  const panelHeight = 96 + card.rows.length * 142;
  lines.push(
    `<rect x="56" y="${panelTop}" width="968" height="${panelHeight}" rx="36" fill="#FFFDF9" stroke="#E6DAD0" stroke-width="2"/>`,
  );

  const maxSets = Math.max(...card.rows.map((row) => row.sets_per_week), 1);
  let y = panelTop + 76;
  for (const row of card.rows) {
    const barMax = 880;
    const barW = Math.max(
      24,
      Math.round((barMax * row.sets_per_week) / maxSets),
    );
    lines.push(
      `<text x="100" y="${y}" font-family="Manrope" font-size="32" font-weight="700" fill="#241610">${escapeXml(row.label)}</text>`,
      `<text x="980" y="${y}" font-family="Manrope" font-size="28" font-weight="700" text-anchor="end" fill="#7D6A60">${formatShareNumber(row.sets_per_week)} подх./нед</text>`,
      `<rect x="100" y="${y + 22}" width="${barMax}" height="22" rx="11" fill="#EFE6DC"/>`,
      `<rect x="100" y="${y + 22}" width="${barW}" height="22" rx="11" fill="#1F7A4D"/>`,
    );
    y += 142;
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="100%" height="100%" fill="#F4ECE3"/>
  <circle cx="980" cy="80" r="240" fill="#CD4918" opacity="0.06"/>
  ${lines.join("\n  ")}
</svg>`;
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

function formatShareNumber(value: number): string {
  return String(Math.round(value * 10) / 10);
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function compactDate(iso: string): string {
  return iso.replaceAll("-", "");
}

function expandCompactDate(value: string): string | null {
  if (!/^\d{8}$/.test(value)) {
    return null;
  }
  const iso = `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`;
  return isIsoDate(iso) ? iso : null;
}
