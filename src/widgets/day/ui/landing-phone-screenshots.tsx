"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";

const SHOTS = [
  {
    id: "today",
    src: "/screenshots/today.webp",
    alt: "Экран «Сегодня» с кольцами БЖУ, весом и приёмами пищи",
    label: "Дневник",
    caption: "Кольца белка и ккал, быстрый вес и приёмы пищи",
  },
  {
    id: "workouts",
    src: "/screenshots/workouts.webp",
    alt: "Раздел «Тренировки» с очередью занятий и планом весов",
    label: "Зал",
    caption: "Очередь тренировок, рабочие веса и фаза цикла",
  },
  {
    id: "muscles",
    src: "/screenshots/muscles.webp",
    alt: "Карта мышц: объём подходов и восстановление по зонам",
    label: "Мышцы",
    caption: "Объём рабочих подходов и восстановление по зонам",
  },
] as const;

export function LandingPhoneScreenshots() {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = SHOTS[activeIndex] ?? SHOTS[0];

  return (
    <div className="relative mx-auto flex w-full max-w-[21.5rem] flex-col items-center gap-3">
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-6 -z-10 rounded-[3rem] bg-[radial-gradient(circle_at_50%_35%,color-mix(in_oklch,var(--primary)_18%,transparent),transparent_72%)] blur-2xl"
      />

      <div
        role="tablist"
        aria-label="Экраны приложения"
        className="surface-inset grid w-full grid-cols-3 rounded-full p-1"
      >
        {SHOTS.map((shot, index) => {
          const selected = index === activeIndex;
          return (
            <button
              key={shot.id}
              type="button"
              role="tab"
              aria-selected={selected}
              className={cn(
                "h-9 rounded-full text-xs font-semibold transition-[background-color,color,box-shadow,transform] duration-200 ease-[var(--ease-out-soft)] active:scale-[0.97] motion-reduce:transition-none",
                selected
                  ? "bg-card text-foreground shadow-xs ring-1 ring-border/60"
                  : "text-muted-foreground hover:text-foreground",
              )}
              onClick={() => {
                if (index !== activeIndex) {
                  haptic("tick");
                  setActiveIndex(index);
                }
              }}
            >
              {shot.label}
            </button>
          );
        })}
      </div>

      <div className="card-surface w-full rounded-[2.6rem] p-2.5 shadow-[0_28px_70px_-18px_oklch(0.2_0.04_45/22%)] ring-1 ring-inset ring-foreground/[0.06]">
        <div
          aria-hidden
          className="mx-auto mb-2 h-1.5 w-14 rounded-full bg-foreground/12"
        />
        <div className="relative aspect-[390/844] w-full overflow-hidden rounded-[2rem] border border-border/60 bg-background">
          {SHOTS.map((shot, index) => {
            const shown = index === activeIndex;
            return (
              <Image
                key={shot.src}
                src={shot.src}
                alt={shot.alt}
                width={390}
                height={844}
                sizes="(max-width: 768px) 88vw, 344px"
                priority={index === 0}
                className={cn(
                  "absolute inset-0 size-full object-cover transition-[opacity,transform] duration-300 ease-[var(--ease-out-soft)] motion-reduce:transition-none",
                  shown
                    ? "scale-100 opacity-100"
                    : "pointer-events-none scale-[0.985] opacity-0",
                )}
              />
            );
          })}
        </div>
      </div>

      <p
        aria-live="polite"
        className="px-2 text-center text-xs font-medium text-muted-foreground"
      >
        {active.caption}
      </p>
    </div>
  );
}
