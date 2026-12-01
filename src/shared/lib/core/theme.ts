export const THEME_COOKIE = "yeah-buddy-theme";
export const LIGHT_THEME_COLOR = "#f4efe8";
export const DARK_THEME_COLOR = "#120d0a";

export type Theme = "light" | "dark";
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

export function persistTheme(theme: Theme) {
  // Cookie Store API is not available in all Mini App webviews.
  // biome-ignore lint/suspicious/noDocumentCookie: SSR reads this cookie on the next request.
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`;
}

function resolveCurrentSurfaceHex(explicitTheme?: Theme): string {
  const root = document.documentElement;
  const theme: Theme =
    explicitTheme ?? (root.classList.contains("dark") ? "dark" : "light");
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
