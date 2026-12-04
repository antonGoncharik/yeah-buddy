export const THEME_COOKIE = "yeah-buddy-theme";
export const PALETTE_COOKIE = "yeah-buddy-palette";
export const BACKDROP_COOKIE = "yeah-buddy-backdrop";
export const LIGHT_THEME_COLOR = "#f4efe8";
export const DARK_THEME_COLOR = "#120d0a";

export type Theme = "light" | "dark";
export type Palette = "warm" | "graphite" | "forest" | "cobalt";
export type BackdropStyle = "doodles" | "glow" | "clean";
type DaySurfaceMood = "rest" | "training" | "deload" | undefined;

const SURFACE_HEX: Record<
  Theme,
  {
    default: string;
    rest: string;
    training: string;
    deload: string;
  }
> = {
  light: {
    default: LIGHT_THEME_COLOR,
    rest: "#e8f0e4",
    training: "#f5eae1",
    deload: "#f5f1ec",
  },
  dark: {
    default: DARK_THEME_COLOR,
    rest: "#071109",
    training: "#110604",
    deload: "#130f0d",
  },
};

const PALETTE_SURFACE_HEX: Record<
  Exclude<Palette, "warm">,
  Record<Theme, string>
> = {
  graphite: { light: "#f2f3f6", dark: "#0c0d10" },
  forest: { light: "#edf3ee", dark: "#09110d" },
  cobalt: { light: "#f2f5fb", dark: "#0a101d" },
};

type TelegramWebApp = {
  isVersionAtLeast?: (version: string) => boolean;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  setBottomBarColor?: (color: string) => void;
};

const TELEGRAM_COLOR_API = "6.1";
const TELEGRAM_BOTTOM_BAR_API = "7.10";

let telegramWebApp: TelegramWebApp | null | undefined;
let telegramLoad: Promise<TelegramWebApp | null> | undefined;
let pendingTelegramColor: string | null = null;

export function parseTheme(value: string | undefined | null): Theme {
  return value === "dark" ? "dark" : "light";
}

export function parsePalette(value: string | undefined | null): Palette {
  if (value === "graphite" || value === "forest" || value === "cobalt") {
    return value;
  }
  return "warm";
}

export function parseBackdrop(value: string | undefined | null): BackdropStyle {
  if (value === "glow" || value === "clean") {
    return value;
  }
  return "doodles";
}

export function persistTheme(theme: Theme) {
  // Cookie Store API is not available in all Mini App webviews.
  // biome-ignore lint/suspicious/noDocumentCookie: SSR reads this cookie on the next request.
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`;
}

export function persistPalette(palette: Palette) {
  // biome-ignore lint/suspicious/noDocumentCookie: SSR reads this cookie on the next request.
  document.cookie = `${PALETTE_COOKIE}=${palette}; path=/; max-age=31536000; samesite=lax`;
}

export function persistBackdrop(backdrop: BackdropStyle) {
  // biome-ignore lint/suspicious/noDocumentCookie: SSR reads this cookie on the next request.
  document.cookie = `${BACKDROP_COOKIE}=${backdrop}; path=/; max-age=31536000; samesite=lax`;
}

function resolveCurrentSurfaceHex(explicitTheme?: Theme): string {
  const root = document.documentElement;
  const theme: Theme =
    explicitTheme ?? (root.classList.contains("dark") ? "dark" : "light");
  const palette = parsePalette(root.dataset.palette);
  if (palette !== "warm") {
    return PALETTE_SURFACE_HEX[palette][theme];
  }
  const day = root.dataset.day as DaySurfaceMood;
  if (day === "rest" || day === "training" || day === "deload") {
    return SURFACE_HEX[theme][day];
  }
  return SURFACE_HEX[theme].default;
}

export function refreshSystemChromeColors(explicitTheme?: Theme) {
  if (typeof document === "undefined") {
    return;
  }
  const color = resolveCurrentSurfaceHex(explicitTheme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", color);
  }
  syncTelegramColor(color);
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
  refreshSystemChromeColors(theme);
}

export function applyPalette(palette: Palette) {
  const root = document.documentElement;
  if (palette === "warm") {
    delete root.dataset.palette;
  } else {
    root.dataset.palette = palette;
  }
  refreshSystemChromeColors();
}

export function applyBackdrop(backdrop: BackdropStyle) {
  const root = document.documentElement;
  if (backdrop === "doodles") {
    delete root.dataset.backdrop;
  } else {
    root.dataset.backdrop = backdrop;
  }
}

function getTelegramWebApp(): Promise<TelegramWebApp | null> {
  if (!telegramLoad) {
    telegramLoad = import("@/shared/lib/telegram")
      .then(({ loadTelegramWebApp }) => loadTelegramWebApp())
      .then((webApp) => {
        telegramWebApp = webApp as TelegramWebApp;
        return telegramWebApp;
      })
      .catch(() => {
        telegramWebApp = null;
        return null;
      });
  }
  return telegramLoad;
}

function paintTelegramColor(color: string, webApp: TelegramWebApp) {
  // setHeaderColor / setBackgroundColor warn on Telegram WebApp 6.0.
  // In fullscreen (8.0+) header color still tints status-bar / dismiss-handle contrast.
  if (!webApp.isVersionAtLeast?.(TELEGRAM_COLOR_API)) {
    return;
  }

  webApp.setHeaderColor?.(color);
  webApp.setBackgroundColor?.(color);
  if (webApp.isVersionAtLeast?.(TELEGRAM_BOTTOM_BAR_API)) {
    webApp.setBottomBarColor?.(color);
  }
}

function syncTelegramColor(color: string) {
  pendingTelegramColor = color;

  if (telegramWebApp !== undefined) {
    if (telegramWebApp) {
      paintTelegramColor(color, telegramWebApp);
    }
    return;
  }

  void getTelegramWebApp().then((webApp) => {
    if (webApp && pendingTelegramColor) {
      paintTelegramColor(pendingTelegramColor, webApp);
    }
  });
}
