export const SETTINGS_PANEL_HISTORY_KEY = "ybSettingsPanel";

export function readSettingsPanelHistory(state: unknown): string | null {
  if (state == null || typeof state !== "object") {
    return null;
  }
  const value = (state as Record<string, unknown>)[SETTINGS_PANEL_HISTORY_KEY];
  if (typeof value !== "string" || value.length === 0) {
    return null;
  }
  return value;
}

export function writeSettingsPanelHistory(
  state: unknown,
  panel: string | null,
): Record<string, unknown> {
  const base =
    state != null && typeof state === "object"
      ? { ...(state as Record<string, unknown>) }
      : {};
  if (panel == null) {
    delete base[SETTINGS_PANEL_HISTORY_KEY];
    return base;
  }
  return { ...base, [SETTINGS_PANEL_HISTORY_KEY]: panel };
}

/** Left or right flick. Vertical scrolling stays a scroll. */
/** Opening a panel may move in. Coming back to the list stays put. */
export function settingsPanelMotion(
  previous: string | null,
  next: string | null,
): "enter" | "static" {
  if (next == null || previous === next) {
    return "static";
  }
  return "enter";
}

export function isSettingsPanelDismissSwipe(dx: number, dy: number): boolean {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  return absX >= 72 && absX >= absY * 1.4;
}
