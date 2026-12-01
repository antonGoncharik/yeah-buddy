import type { SidePlate } from "./rest-load";

export const PLATE_DRAW: Record<SidePlate, { w: number; h: number }> = {
  25: { w: 3.4, h: 20 },
  20: { w: 3.1, h: 17.2 },
  15: { w: 2.8, h: 14.6 },
  10: { w: 2.5, h: 12 },
  5: { w: 2.2, h: 9.2 },
  2.5: { w: 1.9, h: 7.2 },
  1.25: { w: 1.6, h: 5.6 },
};

const PLATE_COLORS: Record<SidePlate, string> = {
  25: "#DC2626",
  20: "#2563EB",
  15: "#D97706",
  10: "#16A34A",
  5: "#475569",
  2.5: "#B45309",
  1.25: "#94A3B8",
};

export function plateColor(kg: number): string {
  return PLATE_COLORS[kg as SidePlate] ?? "currentColor";
}
