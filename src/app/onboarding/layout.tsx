import type { Metadata } from "next";

import { AppProviders } from "@/_app/app-providers";
import { TelegramBoot } from "@/_app/telegram-boot";
import { TelegramGate } from "@/_app/telegram-gate";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    googleBot: { index: false, follow: false },
  },
};

export default async function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AppProviders>
      <TelegramBoot />
      <TelegramGate>
        <div
          className="app-safe-pad mx-auto flex h-[var(--app-viewport-height)] w-full max-w-lg flex-col"
          data-onboarding-ui
        >
          {children}
        </div>
      </TelegramGate>
    </AppProviders>
  );
}
