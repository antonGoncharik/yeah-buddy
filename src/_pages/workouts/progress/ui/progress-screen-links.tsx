"use client";

import { WorkoutsNavSection } from "@/widgets/workout";

export function ProgressScreenLinks() {
  return (
    <WorkoutsNavSection
      items={["review", "food", "muscles", "history"]}
      foodHistoryHref="/today/history"
    />
  );
}
