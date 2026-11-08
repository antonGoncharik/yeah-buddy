import { Suspense } from "react";
import { OnboardingScreen } from "@/_pages/onboarding/onboarding";
import { ScreenLoading } from "@/shared/ui/screen-status";

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <main className="app-viewport-min flex flex-col justify-center px-4">
          <ScreenLoading />
        </main>
      }
    >
      <OnboardingScreen />
    </Suspense>
  );
}
