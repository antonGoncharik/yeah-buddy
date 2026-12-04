import { cookies } from "next/headers";
import {
  DIARY_DENSITY_COOKIE,
  DiaryDensityProvider,
  parseDiaryDensity,
  parseTodayOrder,
  TODAY_ORDER_COOKIE,
  TodayOrderProvider,
} from "@/entities/day";
import {
  BACKDROP_COOKIE,
  PALETTE_COOKIE,
  parseBackdrop,
  parsePalette,
  parseTheme,
  THEME_COOKIE,
} from "@/shared/lib/core";
import { ConfirmProvider } from "@/shared/ui/confirm-provider";
import { DayBackdrop, DayMoodProvider } from "@/shared/ui/day-mood";
import { ThemeProvider } from "@/shared/ui/theme-provider";
import { UndoToastProvider } from "@/shared/ui/undo-toast-provider";

export async function AppProviders({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const theme = parseTheme(cookieStore.get(THEME_COOKIE)?.value);
  const palette = parsePalette(cookieStore.get(PALETTE_COOKIE)?.value);
  const backdrop = parseBackdrop(cookieStore.get(BACKDROP_COOKIE)?.value);
  const density = parseDiaryDensity(
    cookieStore.get(DIARY_DENSITY_COOKIE)?.value,
  );
  const todayOrder = parseTodayOrder(
    cookieStore.get(TODAY_ORDER_COOKIE)?.value,
  );

  return (
    <ThemeProvider
      initialTheme={theme}
      initialPalette={palette}
      initialBackdrop={backdrop}
    >
      <DiaryDensityProvider initialDensity={density}>
        <TodayOrderProvider initialOrder={todayOrder}>
          <ConfirmProvider>
            <UndoToastProvider>
              <DayMoodProvider>
                <DayBackdrop />
                {children}
              </DayMoodProvider>
            </UndoToastProvider>
          </ConfirmProvider>
        </TodayOrderProvider>
      </DiaryDensityProvider>
    </ThemeProvider>
  );
}
