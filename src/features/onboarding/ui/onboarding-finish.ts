import { ensureTodayDay } from "@/entities/day";
import type { RationId } from "@/entities/food";
import type { OnboardingCircle } from "@/entities/onboarding";
import { parseOnboardingState } from "@/entities/onboarding";
import type { PublicProgramId, SharePackKind } from "@/entities/share";
import {
  dismissPendingProgramId,
  isPackToken,
  packPath,
  peekPendingPackToken,
  readSharePackPayload,
} from "@/entities/share";
import type {
  UserActivityLevel,
  UserGoalPace,
  UserTrainingAge,
} from "@/entities/user";
import { mutateJson, patchJson, postJson, writeJson } from "@/shared/api";

export async function loadPendingPackKind(): Promise<SharePackKind | null> {
  const token = peekPendingPackToken();
  if (!token || !isPackToken(token)) {
    return null;
  }

  try {
    const data = await mutateJson(`/api/packs/${token}`);
    return readSharePackPayload(data)?.kind ?? null;
  } catch {
    return null;
  }
}

export async function submitOnboardingFinish({
  omitProtein,
  proteinValue,
  sex,
  goal,
  trainingAge,
  activity,
  goalPace,
  heightCm,
  birthYear,
  bodyWeight,
  anchors,
  pendingKind,
  pendingProgramId,
  replay,
  circle,
  ration,
  gymEnabled,
}: {
  omitProtein: boolean;
  proteinValue: number | null;
  sex: "male" | "female" | null;
  goal: "lose" | "keep" | "gain" | null;
  trainingAge: UserTrainingAge | null;
  activity: UserActivityLevel | null;
  goalPace: UserGoalPace | null;
  heightCm: number | null;
  birthYear: number | null;
  bodyWeight: number | null;
  anchors: {
    squat: number | null;
    bench: number | null;
    deadlift: number | null;
  };
  pendingKind: SharePackKind | null;
  pendingProgramId: PublicProgramId | null;
  replay: boolean;
  circle: OnboardingCircle | "keep";
  ration: RationId | null;
  gymEnabled: boolean;
}): Promise<string> {
  const skipGoals = omitProtein || pendingKind === "meals";
  const data = await postJson("/api/onboarding", {
    ...(skipGoals
      ? {}
      : {
          protein: proteinValue,
          sex,
          goal,
          training_age: trainingAge,
          activity_level: activity,
          goal_pace: goalPace,
          height_cm: heightCm,
          birth_year: birthYear,
          body_weight: bodyWeight,
          anchors,
          ...(replay || ration == null ? {} : { ration }),
        }),
    circle: gymEnabled
      ? onboardingFinishCircle({
          pendingProgramId,
          pendingKind,
          replay,
          circle: circle === "keep" ? "empty" : circle,
        })
      : "keep",
    ...(pendingProgramId ? { fromStart: true } : {}),
    gym_enabled: gymEnabled,
  });

  const onboarding = parseOnboardingState(data);
  if (onboarding) {
    writeJson("/api/settings", { settings: onboarding.settings });
    writeJson("/api/onboarding", data);
  }

  if (pendingProgramId) {
    dismissPendingProgramId(pendingProgramId);
  }

  const pending = peekPendingPackToken();
  if (!replay && pendingKind !== "meals") {
    try {
      const dayId = await ensureTodayDay("rest");
      if (dayId && bodyWeight != null && bodyWeight > 0) {
        await patchJson(`/api/days/${dayId}`, { bodyWeight });
      }
    } catch {
      // still leave the master
    }
  }

  return onboardingExitHref(pending);
}

export function onboardingFinishCircle({
  pendingProgramId,
  pendingKind,
  replay,
  circle,
}: {
  pendingProgramId: PublicProgramId | null;
  pendingKind: SharePackKind | null;
  replay: boolean;
  circle: OnboardingCircle;
}): OnboardingCircle | "keep" {
  if (pendingProgramId) {
    return pendingProgramId;
  }
  if (replay || pendingKind === "workouts") {
    return "keep";
  }
  return circle;
}

export function onboardingExitHref(pendingToken: string | null): string {
  if (pendingToken && isPackToken(pendingToken)) {
    return packPath(pendingToken);
  }
  return "/today";
}
