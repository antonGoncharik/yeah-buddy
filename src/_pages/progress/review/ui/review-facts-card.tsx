"use client";

import type { ReactNode } from "react";
import type { ReviewBrief } from "@/entities/ai";
import {
  LOG_GAP_DAYS,
  longestLogGap,
  reviewRecentWeekLine,
  WEIGHT_DELTA_KG,
} from "@/entities/ai";
import {
  formatBodyWeight,
  formatIsoDate,
  formatSignedBodyWeight,
} from "@/entities/day";
import { pluralDays } from "@/entities/nutrition";
import { pluralWorkouts } from "@/entities/workout";
import { StatGrid } from "./review-blocks";
import { ReviewBodyCard } from "./review-body-card";
import { ReviewConsistencyCard } from "./review-consistency-card";
import { ReviewFoodCard } from "./review-food-card";
import { ReviewGymCard } from "./review-gym-card";
import { ReviewLiftsCard } from "./review-lifts-card";

export function ReviewFactsCard({
  brief,
  afterOverview,
  showGym = true,
  gymFirst = false,
}: {
  brief: ReviewBrief;
  afterOverview?: ReactNode;
  showGym?: boolean;
  gymFirst?: boolean;
}) {
  const food = <ReviewFoodCard brief={brief} />;
  const body = <ReviewBodyCard brief={brief} />;
  const gym = showGym ? (
    <>
      <ReviewGymCard brief={brief} />
      <ReviewLiftsCard brief={brief} />
    </>
  ) : null;

  return (
    <>
      <ReviewOverview brief={brief} showGym={showGym} />
      <ReviewConsistencyCard brief={brief} showGym={showGym} />
      {afterOverview}
      {gymFirst ? (
        <>
          {gym}
          {food}
          {body}
        </>
      ) : (
        <>
          {food}
          {body}
          {gym}
        </>
      )}
    </>
  );
}

function ReviewOverview({
  brief,
  showGym,
}: {
  brief: ReviewBrief;
  showGym: boolean;
}) {
  const weight = weightStat(brief);
  const waist = waistStat(brief);
  const logged = brief.nutrition.logged;
  const foodGap = longestLogGap(
    brief.from,
    brief.to,
    brief.nutrition.days.map((day) => day.date),
  );
  const weekLine = reviewRecentWeekLine({
    to: brief.to,
    days: brief.nutrition.days,
    sessions: brief.gym.sessions,
    gym: showGym,
  });
  const foodDetail = [
    logged > 0 && logged < brief.range - 1 ? `из ${brief.range}` : null,
    brief.range >= 7 && foodGap >= LOG_GAP_DAYS ? `пауза ${foodGap} дн.` : null,
  ]
    .filter((part): part is string => part != null)
    .join(" · ");

  return (
    <section className="card-surface animate-rise flex flex-col gap-3.5 px-4 py-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-foreground">
          За {brief.range} {pluralDays(brief.range)}
        </p>
        <span className="rounded-full bg-muted/65 px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
          {formatIsoDate(brief.from, "d MMM")} –{" "}
          {formatIsoDate(brief.to, "d MMM")}
        </span>
      </div>
      {weekLine ? (
        <p className="text-sm leading-snug text-muted-foreground">{weekLine}</p>
      ) : null}
      <StatGrid
        size="lg"
        items={[
          {
            label: logged > 0 ? "С едой" : "Еда",
            value: logged > 0 ? String(logged) : "нет",
            detail: foodDetail || null,
            quiet: logged === 0,
          },
          ...(showGym
            ? [
                {
                  label: "Зал",
                  value:
                    brief.gym.completed > 0
                      ? String(brief.gym.completed)
                      : "нет",
                  detail:
                    brief.gym.completed > 0
                      ? pluralWorkouts(brief.gym.completed)
                      : null,
                  quiet: brief.gym.completed === 0,
                },
              ]
            : []),
          weight ?? { label: "Вес", value: "" },
          waist ?? { label: "Талия", value: "" },
        ]}
      />
    </section>
  );
}

function weightStat(
  brief: ReviewBrief,
): { label: string; value: string; detail?: string | null } | null {
  const weight = brief.nutrition.weight;
  if (weight.end == null) {
    return null;
  }
  if (
    weight.start != null &&
    weight.delta != null &&
    Math.abs(weight.delta) >= WEIGHT_DELTA_KG
  ) {
    return {
      label: "Вес",
      value: `${formatSignedBodyWeight(weight.delta)} кг`,
      detail: `${formatBodyWeight(weight.start)} → ${formatBodyWeight(weight.end)}`,
    };
  }
  return {
    label: "Вес",
    value: `${formatBodyWeight(weight.end)} кг`,
  };
}

function waistStat(
  brief: ReviewBrief,
): { label: string; value: string; detail?: string | null } | null {
  const waist = brief.nutrition.waist;
  if (waist == null || waist.end == null) {
    return null;
  }
  if (waist.delta != null && waist.delta !== 0) {
    return {
      label: "Талия",
      value: `${formatSignedBodyWeight(waist.delta)} см`,
      detail:
        waist.start != null
          ? `${formatBodyWeight(waist.start)} → ${formatBodyWeight(waist.end)}`
          : null,
    };
  }
  return {
    label: "Талия",
    value: `${formatBodyWeight(waist.end)} см`,
  };
}
