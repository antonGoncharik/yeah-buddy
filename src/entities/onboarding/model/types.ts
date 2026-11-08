import type { UserSettings } from "@/entities/user/@x/onboarding";
import type { ProgramPresetId } from "@/entities/workout/@x/onboarding";

export type OnboardingCircle = ProgramPresetId | "empty";

export type OnboardingState = {
  completed: boolean;
  settings: UserSettings;
  circle: OnboardingCircle;
};
