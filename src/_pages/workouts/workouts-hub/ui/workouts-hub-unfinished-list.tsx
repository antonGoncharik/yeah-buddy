"use client";

import { useDiaryDensity } from "@/entities/day";
import type { RecentWorkoutSession } from "@/entities/workout";
import { formatWorkDate, WORKOUT_KIND_LABELS } from "@/entities/workout";

import { WorkoutsHubSessionLink } from "./workouts-hub-session-link";

export function WorkoutsHubUnfinishedList({
  items,
}: {
  items: RecentWorkoutSession[];
}) {
  const { density } = useDiaryDensity();
  const compact = density === "compact";

  if (items.length === 0) {
    return null;
  }

  return (
    <ul className="animate-rise flex flex-col gap-2">
      {items.map((item) => (
        <li key={item.session.id}>
          <WorkoutsHubSessionLink
            href={`/workouts/sessions/${item.session.id}`}
            compact={compact}
            eyebrow={
              <span className="text-primary">
                Не закончена · {formatWorkDate(item.session.session_date)}
              </span>
            }
            title={
              item.template_name ??
              WORKOUT_KIND_LABELS[item.session.workout_type]
            }
          />
        </li>
      ))}
    </ul>
  );
}
