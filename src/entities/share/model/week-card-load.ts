import { listWeek } from "@/entities/day/@x/share/index.server";

import { getStrengthProgress } from "@/entities/workout/@x/share/index.server";

import {
  buildWeekCard,
  type WeekCard,
  type WeekCardExercise,
} from "./week-card";

export async function loadWeekCard(userId: string): Promise<WeekCard | null> {
  const [week, progress] = await Promise.all([
    listWeek(userId),
    getStrengthProgress(userId),
  ]);
  const exercises: WeekCardExercise[] = progress.exercises.map((exercise) => ({
    name: exercise.name,
    category: exercise.category,
    fromWork: exercise.from_work,
    points: exercise.points.map((point) => ({
      date: point.date,
      weight: point.weight,
      fromPlan: point.from_plan,
    })),
  }));

  return buildWeekCard({
    today: week.today,
    slots: week.items,
    exercises,
  });
}
