"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  applyBackdrop,
  applyPalette,
  applyTheme,
  type BackdropStyle,
  type Palette,
  persistBackdrop,
  persistPalette,
  persistTheme,
  type Theme,
} from "@/shared/lib/core";

const ThemeContext = createContext<{
  theme: Theme;
  setTheme: (theme: Theme) => void;
  palette: Palette;
  setPalette: (palette: Palette) => void;
  backdrop: BackdropStyle;
  setBackdrop: (backdrop: BackdropStyle) => void;
} | null>(null);

export function ThemeProvider({
  children,
  initialTheme,
  initialPalette = "warm",
  initialBackdrop = "doodles",
}: {
  children: React.ReactNode;
  initialTheme: Theme;
  initialPalette?: Palette;
  initialBackdrop?: BackdropStyle;
}) {
  const [theme, setThemeState] = useState(initialTheme);
  const [palette, setPaletteState] = useState<Palette>(initialPalette);
  const [backdrop, setBackdropState] = useState<BackdropStyle>(initialBackdrop);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    applyPalette(palette);
  }, [palette]);

  useEffect(() => {
    applyBackdrop(backdrop);
  }, [backdrop]);

  const setTheme = useCallback((next: Theme) => {
    persistTheme(next);
    applyTheme(next);
    setThemeState(next);
  }, []);

  const setPalette = useCallback((next: Palette) => {
    persistPalette(next);
    applyPalette(next);
    setPaletteState(next);
  }, []);

  const setBackdrop = useCallback((next: BackdropStyle) => {
    persistBackdrop(next);
    applyBackdrop(next);
    setBackdropState(next);
  }, []);

  const value = useMemo(
    () => ({ theme, setTheme, palette, setPalette, backdrop, setBackdrop }),
    [backdrop, palette, setBackdrop, setPalette, setTheme, theme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return context;
}
