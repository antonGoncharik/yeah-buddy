import { ImageResponse } from "next/og";
import { programPresetSummary } from "@/entities/workout/@x/share";
import { APP_NAME } from "@/shared/lib/core";
import {
  loadOgFonts,
  OG_CARD,
  OG_CLAY,
  OG_CONTENT_TYPE,
  OG_INK,
  OG_LINE,
  OG_MUTED,
  OG_PAPER,
  OG_SIZE,
} from "@/shared/lib/og/index.server";
import type { PublicProgramId } from "../model/program-public";
import { publicProgramCards } from "../model/program-public";
import { featuredProgramPreset } from "../model/program-start";

export const PROGRAM_OG_SIZE = OG_SIZE;
export const PROGRAM_OG_CONTENT_TYPE = OG_CONTENT_TYPE;

export async function programOgImage(
  id: PublicProgramId,
): Promise<ImageResponse> {
  const card = publicProgramCards().find((item) => item.id === id);
  const preset = featuredProgramPreset(id);
  const name = card?.name ?? preset.name;
  const summary = clip(card?.summary ?? programPresetSummary(preset), 90);
  const fonts = await loadOgFonts();

  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        background: OG_PAPER,
        color: OG_INK,
        fontFamily: "Manrope",
        padding: "56px 64px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div
          style={{
            display: "flex",
            background: OG_CLAY,
            color: OG_CARD,
            borderRadius: 999,
            padding: "8px 22px",
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: 1.5,
          }}
        >
          {APP_NAME.toUpperCase()}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div
          style={{
            display: "flex",
            fontSize: 78,
            fontWeight: 700,
            letterSpacing: -2.5,
            lineHeight: 1.05,
          }}
        >
          {name}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 28,
            maxWidth: 960,
            border: `1.5px solid ${OG_LINE}`,
            borderRadius: 32,
            background: OG_CARD,
            padding: "24px 30px",
            fontSize: 30,
            fontWeight: 500,
            lineHeight: 1.35,
            color: OG_MUTED,
          }}
        >
          {summary}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 22,
          fontWeight: 700,
          letterSpacing: 2.5,
          color: OG_CLAY,
        }}
      >
        ГОТОВАЯ ПРОГРАММА · TELEGRAM
      </div>
    </div>,
    {
      ...OG_SIZE,
      fonts,
    },
  );
}

function clip(value: string, max: number): string {
  const trimmed = value.trim();
  if (trimmed.length <= max) {
    return trimmed;
  }
  return `${trimmed.slice(0, max - 1).trimEnd()}…`;
}
