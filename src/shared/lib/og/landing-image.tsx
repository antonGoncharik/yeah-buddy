import { readFile } from "node:fs/promises";
import { ImageResponse } from "next/og";
import {
  APP_NAME,
  OPEN_VIA_BOT_LEAD,
  OPEN_VIA_BOT_POINTS,
} from "@/shared/lib/core";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";
export const OG_ALT = `${APP_NAME} — день отдыха и день зала`;

const PAPER = "#F4ECE3";
const INK = "#1C1613";
const MUTED = "#6F6259";
const CLAY = "#CD4918";
const CARD = "#FFFDF9";
const LINE = "#E8DDD1";

const FONT_FILES = [
  ["Manrope-Medium.ttf", 500],
  ["Manrope-Bold.ttf", 700],
] as const;

export const OG_PAPER = PAPER;
export const OG_INK = INK;
export const OG_MUTED = MUTED;
export const OG_CLAY = CLAY;
export const OG_CARD = CARD;
export const OG_LINE = LINE;

export async function loadOgFonts(): Promise<
  Array<{
    name: string;
    data: ArrayBuffer;
    weight: 500 | 700;
    style: "normal";
  }>
> {
  return Promise.all(
    FONT_FILES.map(async ([file, weight]) => {
      const bytes = await readFile(
        new URL(`../../../assets/fonts/${file}`, import.meta.url),
      );
      return {
        name: "Manrope",
        data: bytes.buffer.slice(
          bytes.byteOffset,
          bytes.byteOffset + bytes.byteLength,
        ),
        weight,
        style: "normal" as const,
      };
    }),
  );
}

export async function landingOgImage(): Promise<ImageResponse> {
  const fonts = await loadOgFonts();

  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        background: PAPER,
        color: INK,
        fontFamily: "Manrope",
        padding: "56px 64px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div
          style={{
            display: "flex",
            background: CLAY,
            color: CARD,
            borderRadius: 999,
            padding: "8px 22px",
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: 1.5,
          }}
        >
          В TELEGRAM
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div
          style={{
            display: "flex",
            fontSize: 92,
            fontWeight: 700,
            letterSpacing: -3,
            lineHeight: 1,
          }}
        >
          {APP_NAME}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 20,
            maxWidth: 920,
            fontSize: 32,
            fontWeight: 500,
            lineHeight: 1.35,
            color: MUTED,
          }}
        >
          {OPEN_VIA_BOT_LEAD}
        </div>
      </div>
      <div style={{ display: "flex", gap: 18 }}>
        {OPEN_VIA_BOT_POINTS.map((chip) => (
          <div
            key={chip.title}
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              border: `1.5px solid ${LINE}`,
              borderRadius: 32,
              background: CARD,
              padding: "24px 28px",
            }}
          >
            <div style={{ display: "flex", fontSize: 28, fontWeight: 700 }}>
              {chip.title}
            </div>
            <div
              style={{
                display: "flex",
                marginTop: 8,
                fontSize: 20,
                fontWeight: 500,
                lineHeight: 1.35,
                color: MUTED,
              }}
            >
              {chip.body}
            </div>
          </div>
        ))}
      </div>
    </div>,
    {
      ...OG_SIZE,
      fonts,
    },
  );
}
