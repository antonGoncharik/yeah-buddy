"use client";

import { WorkoutsNavSection } from "@/widgets/workout";

export function WorkoutHistoryNavLinks() {
  return (
    <WorkoutsNavSection
      items={["review", "food", "progress"]}
      reviewFrom="gym"
      foodHistoryHref="/today/history?from=settings"
    />
  );
}
