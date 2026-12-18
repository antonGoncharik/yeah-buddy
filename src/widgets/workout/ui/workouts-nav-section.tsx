"use client";

import { reviewHref } from "@/entities/ai";
import { REVIEW_LABEL, STRENGTH_LABEL } from "@/entities/workout";
import {
  BarbellDoodle,
  ChartDoodle,
  DumbbellDoodle,
  MealDayDoodle,
} from "@/shared/ui/doodles";
import { NavRow } from "@/shared/ui/nav-row";

const LINKS = {
  review: {
    href: "/settings/review",
    title: REVIEW_LABEL,
    hint: "За 14, 30, 90 или 180 дней",
    icon: <ChartDoodle />,
  },
  food: (href: string) => ({
    href,
    title: "История еды",
    hint: "БЖУ и вес по дням",
    icon: <MealDayDoodle />,
  }),
  progress: {
    href: "/workouts/progress",
    title: STRENGTH_LABEL,
    hint: "Как менялись за 90 или 180 дней",
    icon: <BarbellDoodle />,
  },
  muscles: {
    href: "/workouts/muscles",
    title: "Мышцы",
    hint: "Схема нагрузки и пропусков",
    icon: <DumbbellDoodle />,
  },
  history: {
    href: "/workouts/history",
    title: "История тренировок",
    hint: "Какие были занятия",
    icon: <DumbbellDoodle />,
  },
} as const;

export type WorkoutsNavLinkId = keyof typeof LINKS;

export function WorkoutsNavSection({
  items,
  foodHistoryHref = "/today/history",
  reviewFrom = "workouts",
}: {
  items: readonly WorkoutsNavLinkId[];
  foodHistoryHref?: string;
  reviewFrom?: string;
}) {
  return (
    <section className="card-surface animate-rise divide-y divide-border/70 px-5 py-2">
      {items.map((id) => {
        const row =
          id === "food"
            ? LINKS.food(foodHistoryHref)
            : id === "review"
              ? { ...LINKS.review, href: reviewHref(reviewFrom) }
              : LINKS[id];
        return (
          <NavRow
            key={id}
            href={row.href}
            title={row.title}
            hint={row.hint}
            icon={row.icon}
          />
        );
      })}
    </section>
  );
}
