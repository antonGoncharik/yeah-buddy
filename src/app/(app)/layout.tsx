import type { Metadata } from "next";
import { AppProviders } from "@/_app/app-providers";
import { BottomNav } from "@/_app/bottom-nav";
import { OutboxSync } from "@/_app/outbox-sync";
import { ResetWindowScroll } from "@/_app/reset-window-scroll";
import { TelegramBackSwipeGuard } from "@/_app/telegram-back-swipe-guard";
import { TelegramBoot } from "@/_app/telegram-boot";
import { TelegramGate } from "@/_app/telegram-gate";
import { MealDraftCatcher } from "@/features/meal-chat";
import { OnboardingGate } from "@/features/onboarding";
import { BuddyCatcher } from "@/widgets/buddy";
import { CoachCatcher } from "@/widgets/coach";
import { PackCatcher } from "@/widgets/share";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    googleBot: { index: false, follow: false },
  },
};

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AppProviders>
      <TelegramBoot />
      <TelegramGate>
        <OnboardingGate>
          <div
            className="app-safe-pad app-viewport-min mx-auto w-full min-w-0 max-w-lg pb-[var(--app-nav-clearance)]"
            data-diary-compact-scope
          >
            <ResetWindowScroll />
            <TelegramBackSwipeGuard />
            <CoachCatcher>
              <BuddyCatcher>
                <MealDraftCatcher>
                  <PackCatcher>{children}</PackCatcher>
                </MealDraftCatcher>
              </BuddyCatcher>
            </CoachCatcher>
            <OutboxSync />
          </div>
          <BottomNav />
        </OnboardingGate>
      </TelegramGate>
    </AppProviders>
  );
}
