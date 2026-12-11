"use client";

import { WEIGHT_DELTA_KG } from "@/entities/ai";
import {
  type BodyWeightWindow,
  formatBodyWeight,
  formatProteinPerKg,
  formatSignedBodyWeight,
} from "@/entities/day";
import {
  DAY_TYPE_LABELS,
  formatKcal,
  formatMacro,
  GOAL_BAND_LABELS,
  type MacroAverages,
  type NutritionHits,
  type NutritionRange,
  pluralDays,
  type proteinPerKgStats,
} from "@/entities/nutrition";
import { MeterBar } from "@/shared/ui/meter-bar";

export function NutritionHistoryStats({
  days,
  count,
  rest,
  training,
  hits,
  perKg,
  weight,
}: {
  days: NutritionRange;
  count: number;
  rest: MacroAverages | null;
  training: MacroAverages | null;
  hits: NutritionHits;
  perKg: ReturnType<typeof proteinPerKgStats>;
  weight: BodyWeightWindow | null;
}) {
  const showHits =
    hits.proteinTotal > 0 ||
    hits.fatTotal > 0 ||
    hits.carbsTotal > 0 ||
    hits.kcalTotal > 0;
  const showWeight =
    weight?.start != null &&
    weight.end != null &&
    weight.delta != null &&
    Math.abs(weight.delta) >= WEIGHT_DELTA_KG;

  return (
    <section className="card-surface animate-rise flex flex-col gap-4 px-4 py-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-xs font-medium tracking-tight text-muted-foreground">
          За {days} дней
        </p>
        <p className="font-num text-2xl font-bold leading-none">
          {count}
          <span className="ml-1.5 font-sans text-sm font-medium text-muted-foreground">
            {pluralDays(count)}
          </span>
        </p>
      </div>
      {rest || training ? (
        <div
          className={
            rest && training
              ? "grid grid-cols-1 gap-2.5 sm:grid-cols-2"
              : "flex flex-col gap-2.5"
          }
        >
          {rest ? (
            <TypeAverage label={DAY_TYPE_LABELS.rest} stats={rest} />
          ) : null}
          {training ? (
            <TypeAverage label={DAY_TYPE_LABELS.training} stats={training} />
          ) : null}
        </div>
      ) : null}
      {showWeight ? (
        <p className="font-num text-sm font-medium">
          Вес {formatBodyWeight(weight.start ?? 0)} →{" "}
          {formatBodyWeight(weight.end ?? 0)}{" "}
          <span className="text-muted-foreground">
            ({formatSignedBodyWeight(weight.delta ?? 0)} кг)
          </span>
        </p>
      ) : null}
      {showHits ? (
        <div className="flex flex-col gap-3 border-t border-border/40 pt-3.5">
          <HitRow
            label={`Белок в цели (${GOAL_BAND_LABELS.protein})`}
            hit={hits.proteinHit}
            total={hits.proteinTotal}
            barClass="bg-[var(--macro-protein)]"
          />
          <HitRow
            label={`Жир в цели (${GOAL_BAND_LABELS.fat})`}
            hit={hits.fatHit}
            total={hits.fatTotal}
            barClass="bg-[var(--macro-fat)]"
          />
          <HitRow
            label={`Углеводы в цели (${GOAL_BAND_LABELS.carbs})`}
            hit={hits.carbsHit}
            total={hits.carbsTotal}
            barClass="bg-[var(--macro-carbs)]"
          />
          <HitRow
            label={`Калории в цели (${GOAL_BAND_LABELS.kcal})`}
            hit={hits.kcalHit}
            total={hits.kcalTotal}
            barClass="bg-primary"
          />
          {perKg ? (
            <p className="text-sm text-muted-foreground">
              Белок {formatProteinPerKg(perKg.fact)} при цели{" "}
              {formatProteinPerKg(perKg.target)}
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function TypeAverage({
  label,
  stats,
}: {
  label: string;
  stats: MacroAverages;
}) {
  return (
    <div className="surface-inset flex flex-col gap-1 px-3.5 py-3">
      <p className="text-xs font-medium text-muted-foreground">
        {label} · <span className="font-num">{stats.count}</span>{" "}
        {pluralDays(stats.count)}
      </p>
      <p className="font-num text-xl font-bold">
        {formatKcal(stats.fact.kcal)}
        <span className="ml-1.5 font-sans text-xs font-medium text-muted-foreground">
          / {formatKcal(stats.target.kcal)} ккал
        </span>
      </p>
      <p className="font-num text-xs text-muted-foreground">
        Б {formatMacro(stats.fact.protein)} /{" "}
        {formatMacro(stats.target.protein)} · Ж {formatMacro(stats.fact.fat)} /{" "}
        {formatMacro(stats.target.fat)} · У {formatMacro(stats.fact.carbs)} /{" "}
        {formatMacro(stats.target.carbs)}
      </p>
    </div>
  );
}

function HitRow({
  label,
  hit,
  total,
  barClass,
}: {
  label: string;
  hit: number;
  total: number;
  barClass: string;
}) {
  if (total === 0) {
    return null;
  }

  const ratio = hit / total;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <p className="font-medium">{label}</p>
        <p className="font-num text-xs font-medium text-muted-foreground">
          {hit} из {total}
        </p>
      </div>
      <MeterBar ratio={ratio} barClass={barClass} />
    </div>
  );
}
