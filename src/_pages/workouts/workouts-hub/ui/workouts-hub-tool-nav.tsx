"use client";

import { reviewHref } from "@/entities/ai";
import {
  HUB_WEIGHT_NAV_HINT,
  REVIEW_LABEL,
  STRENGTH_LABEL,
} from "@/entities/workout";
import {
  BarbellDoodle,
  ChartDoodle,
  DumbbellDoodle,
} from "@/shared/ui/doodles";
import { NavRow } from "@/shared/ui/nav-row";

export function WorkoutsHubToolNav() {
  return (
    <>
      <NavRow
        href="/workouts/exercises"
        title="Упражнения"
        hint={HUB_WEIGHT_NAV_HINT}
        icon={<DumbbellDoodle />}
      />
      <NavRow
        href="/workouts/progress"
        title={STRENGTH_LABEL}
        hint="За 90, 180 дней и с первой записи"
        icon={<BarbellDoodle />}
      />
      <NavRow
        href="/workouts/muscles"
        title="Мышцы"
        hint="Схема нагрузки и пропусков"
        icon={<ChartDoodle />}
      />
      <NavRow
        href={reviewHref("workouts")}
        title={REVIEW_LABEL}
        hint="За 14, 30, 90 или 180 дней"
        icon={<ChartDoodle />}
      />
    </>
  );
}
