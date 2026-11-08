import { getMuscleSnapshot } from "@/entities/workout/@x/share/index.server";

import { buildMuscleWeekCard, type MuscleWeekCard } from "./muscle-week-card";

export async function loadMuscleWeekCard(
  userId: string,
): Promise<MuscleWeekCard | null> {
  const snapshot = await getMuscleSnapshot(userId, 7);
  return buildMuscleWeekCard(snapshot);
}
