"use client";

import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { useDiaryDensity } from "@/entities/day";
import type { MealType } from "@/entities/nutrition";
import { DAY_TYPE_LABELS, getMealLabel } from "@/entities/nutrition";
import { cn } from "@/shared/lib/core";
import { IconBone, TextBone } from "@/shared/ui/skeleton";
import {
  mealActionBarClass,
  mealActionPrimarySegmentClass,
} from "@/widgets/day";

const MEAL_ICON_CLASS: Record<MealType, string> = {
  breakfast: "h-5 w-4",
  lunch: "size-4",
  snack: "size-4",
  dinner: "size-4",
  pre_workout: "h-3.5 w-7",
  post_workout: "h-3.5 w-8",
};

const REST_MEALS: Array<{
  mealType: MealType;
  kcal: string;
  macros: string;
  items: Array<{ name: string; grams: string; kcal: string }>;
}> = [
  {
    mealType: "breakfast",
    kcal: "752 ккал",
    macros: "Б 35,1 · Ж 22,0 · У 97,3",
    items: [
      { name: "Овсянка сухая", grams: "155 г", kcal: "574" },
      { name: "Яйца куриные", grams: "115 г", kcal: "178" },
    ],
  },
  {
    mealType: "lunch",
    kcal: "733 ккал",
    macros: "Б 45,1 · Ж 14,5 · У 105,3",
    items: [
      { name: "Рис сухой", grams: "135 г", kcal: "473" },
      { name: "Куриное филе сырое", grams: "155 г", kcal: "171" },
      { name: "Оливковое масло", grams: "10 г", kcal: "90" },
    ],
  },
  {
    mealType: "snack",
    kcal: "78 ккал",
    macros: "Б 0,0 · Ж 0,0 · У 21,0",
    items: [{ name: "Яблоко", grams: "150 г", kcal: "78" }],
  },
  {
    mealType: "dinner",
    kcal: "408 ккал",
    macros: "Б 29,8 · Ж 17,5 · У 32,8",
    items: [
      { name: "Творог 5%", grams: "155 г", kcal: "188" },
      { name: "Банан", grams: "120 г", kcal: "115" },
      { name: "Грецкий орех", grams: "15 г", kcal: "105" },
    ],
  },
];

const FREQUENT_CHIPS = [
  "Яйца куриные · 50 г = 1 шт",
  "Оливковое масло · 10 мл",
  "Яблоко · 150 г = 1 шт",
  "Творог 5% · 150 г",
] as const;

export function TodayDayTypeSkeleton() {
  return (
    <div
      className="card-surface flex flex-wrap items-center gap-2 border-primary/20 bg-[color-mix(in_oklch,var(--primary)_7%,var(--card))] p-2"
      aria-hidden
    >
      <span className="inline-flex min-h-11 shrink-0 items-center rounded-xl border border-border/60 bg-card/90 px-3 py-2">
        <TextBone
          text={DAY_TYPE_LABELS.rest}
          className="text-sm font-semibold"
        />
      </span>
      <IconBone className="ml-auto size-11 shrink-0 rounded-full" />
      <span className="flex min-h-11 w-full min-w-0 basis-full items-center gap-2.5 px-2 py-1">
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <TextBone text="осталось 1 975 ккал" className="text-sm" />
          <TextBone text="белок 110 г" className="text-xs" />
        </span>
      </span>
    </div>
  );
}

function MealItemSkeleton({
  name,
  grams,
  kcal,
}: {
  name: string;
  grams: string;
  kcal: string;
}) {
  return (
    <div className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-2 py-0.5">
      <div className="min-w-0 px-1 py-2">
        <TextBone text={name} className="text-[0.9375rem] font-medium" />
      </div>
      <span className="rounded-lg bg-muted/55 px-2 py-1 text-right">
        <TextBone text={grams} className="text-xs font-medium" />
      </span>
      <span className="min-w-11 px-1.5 text-right">
        <TextBone text={kcal} className="text-[0.9375rem] font-semibold" />
      </span>
    </div>
  );
}

function MealCardSkeleton({
  meal,
  compact,
}: {
  meal: (typeof REST_MEALS)[number];
  compact: boolean;
}) {
  return (
    <section
      className={cn(
        "card-surface flex min-w-0 flex-col px-4",
        compact ? "gap-1.5 py-2" : "gap-3 py-4",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {compact ? (
            <IconBone className={MEAL_ICON_CLASS[meal.mealType]} />
          ) : (
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10">
              <IconBone className={MEAL_ICON_CLASS[meal.mealType]} />
            </span>
          )}
          <div className="min-w-0">
            <h2
              className={cn(
                "truncate font-semibold tracking-tight",
                compact ? "text-base leading-tight" : "text-lg leading-snug",
              )}
            >
              <TextBone text={getMealLabel(meal.mealType)} />
            </h2>
            <p className="truncate text-xs leading-tight">
              <TextBone text={meal.macros} />
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <TextBone
            text={meal.kcal}
            className="text-base font-bold tabular-nums"
          />
          <span
            className="flex size-10 items-center justify-center"
            aria-hidden
          >
            <IconBone className="size-4" />
          </span>
        </div>
      </div>

      {meal.items.map((item) => (
        <MealItemSkeleton
          key={item.name}
          name={item.name}
          grams={item.grams}
          kcal={item.kcal}
        />
      ))}

      <div className={mealActionBarClass}>
        <div className={mealActionPrimarySegmentClass}>
          <IconBone className="size-4 rounded-sm" />
          <TextBone text="Добавить" />
        </div>
      </div>
    </section>
  );
}

function TodayTailSkeleton({ compact }: { compact: boolean }) {
  return (
    <>
      <div className="flex h-10 items-center justify-center">
        <TextBone text="Запомнить на дни без зала" className="text-sm" />
      </div>
      <div className={cn("flex flex-col", compact ? "gap-1.5" : "gap-2")}>
        <p className={cn("px-1 font-medium", compact ? "text-xs" : "text-sm")}>
          <TextBone text="Частые" />
        </p>
        <div className="flex gap-2 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {FREQUENT_CHIPS.map((chip) => (
            <span
              key={chip}
              className={cn(
                "shrink-0 rounded-full border border-border bg-card px-3 shadow-sm",
                compact ? "min-h-10 py-2 text-sm" : "min-h-12 py-2 text-base",
              )}
            >
              <TextBone text={chip} className="font-medium" />
            </span>
          ))}
        </div>
      </div>
      <div className="card-surface overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between gap-3 px-4 py-3.5 font-semibold">
          <TextBone text="Ещё на сегодня" />
          <span className="text-xl font-normal" aria-hidden>
            <TextBone text="+" />
          </span>
        </div>
      </div>
    </>
  );
}

function DiaryLinksSkeleton() {
  return (
    <nav className="grid grid-cols-3 gap-2" aria-hidden>
      {["Неделя", "История еды", "Спросить"].map((label) => (
        <span
          key={label}
          className="flex min-h-11 items-center justify-center rounded-xl border border-border px-1.5 text-center text-sm"
        >
          <TextBone text={label} />
        </span>
      ))}
    </nav>
  );
}

export function TodayLoadingSkeleton() {
  const { density } = useDiaryDensity();
  const compact = density === "compact";
  const meals = REST_MEALS.map((meal) => (
    <MealCardSkeleton key={meal.mealType} meal={meal} compact={compact} />
  ));
  const tail = <TodayTailSkeleton compact={compact} />;

  return (
    <div
      role="status"
      aria-label="Загрузка дня"
      aria-busy="true"
      className="flex w-full flex-col gap-5"
    >
      <TodayDayTypeSkeleton />
      <div className="flex flex-col gap-3">{meals}</div>
      <div className="flex flex-col gap-3">{tail}</div>
      <DiaryLinksSkeleton />
      <p className="sr-only">Загрузка…</p>
    </div>
  );
}

function RouteHeaderSkeleton({ title }: { title: string }) {
  return (
    <header className="flex w-full items-center gap-2 px-0 py-3">
      <div className="min-w-0 flex-1">
        <div className="-ml-2 flex max-w-full items-center gap-1.5 px-2 py-1">
          <TextBone
            text={title}
            className="text-2xl font-semibold tracking-tight"
          />
          <IconBone className="size-5" />
        </div>
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-1" aria-hidden>
        <span className="flex size-11 items-center justify-center">
          <IconBone className="size-6" />
        </span>
        <span className="flex size-11 items-center justify-center">
          <IconBone className="size-6" />
        </span>
      </div>
    </header>
  );
}

export function TodayRouteLoading() {
  const { density } = useDiaryDensity();
  const compact = density === "compact";
  const titleDate = format(new Date(), "d MMMM", { locale: ru });

  return (
    <div
      className={cn(
        "screen-pad-x flex w-full flex-col",
        compact ? "gap-2" : "gap-3.5",
      )}
    >
      <div className="today-chrome">
        <div className="today-chrome-head">
          <RouteHeaderSkeleton title={titleDate} />
        </div>
      </div>
      <div className="flex flex-col gap-4 pb-4">
        <TodayLoadingSkeleton />
      </div>
    </div>
  );
}
