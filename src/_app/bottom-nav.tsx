"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  type ComponentType,
  type MouseEvent,
  useEffect,
  useState,
} from "react";
import { readSettingsPayload } from "@/entities/user";
import { peekJson } from "@/shared/api";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import {
  Doodle,
  DUMBBELL_VIEWBOX,
  DumbbellMark,
  MealDayDoodle,
  SlidersDoodle,
} from "@/shared/ui/doodles";

function DumbbellNavIcon({ className }: { className?: string }) {
  return (
    <Doodle className={className} viewBox={DUMBBELL_VIEWBOX}>
      <DumbbellMark />
    </Doodle>
  );
}

const BASE_ITEMS: Array<{
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  gymOnly?: boolean;
}> = [
  { href: "/today", label: "Сегодня", icon: MealDayDoodle },
  {
    href: "/workouts",
    label: "Тренировки",
    icon: DumbbellNavIcon,
    gymOnly: true,
  },
  { href: "/settings", label: "Настройки", icon: SlidersDoodle },
];

export function BottomNav() {
  const pathname = usePathname();
  const from = useSearchParams().get("from");
  const [gymEnabled, setGymEnabled] = useState(true);
  const activeHref = navActiveHref(pathname, from, gymEnabled);
  const [wiggleHref, setWiggleHref] = useState<string | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: re-read settings cache after navigation
  useEffect(() => {
    const settings = readSettingsPayload(peekJson("/api/settings"));
    if (settings) {
      setGymEnabled(settings.gym_enabled);
    }
  }, [pathname]);

  const items = BASE_ITEMS.filter((item) => !item.gymOnly || gymEnabled);
  const activeIndex = items.findIndex((item) => item.href === activeHref);
  const count = items.length;

  function onTabClick(href: string, event: MouseEvent<HTMLAnchorElement>) {
    haptic("tap");
    if (pathname !== href) {
      return;
    }
    event.preventDefault();
    if (typeof window !== "undefined" && window.scrollY > 24) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    setWiggleHref(null);
    requestAnimationFrame(() => setWiggleHref(href));
  }

  return (
    <nav className="app-bottom-nav app-fixed-bottom pointer-events-none fixed inset-x-0 z-30 flex justify-center px-4">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -top-6 bottom-0 bg-[linear-gradient(to_top,var(--background)_22%,color-mix(in_oklch,var(--background)_68%,transparent)_65%,transparent)]"
      />
      <ul
        className={cn(
          "pointer-events-auto relative mx-auto grid h-15 w-full max-w-[22.5rem] items-center gap-1 rounded-full border border-border/65 bg-card/82 p-1.5 shadow-[0_12px_32px_-8px_oklch(0.18_0.03_45/22%),0_2px_6px_oklch(0.2_0.03_45/8%),inset_0_1px_0_oklch(1_0_0/58%)] backdrop-blur-2xl backdrop-saturate-150 dark:border-white/12 dark:bg-card/78 dark:shadow-[0_14px_36px_-6px_oklch(0_0_0/55%),inset_0_1px_0_oklch(1_0_0/10%)]",
          count === 2 ? "grid-cols-2 max-w-[16.5rem]" : "grid-cols-3",
        )}
      >
        {activeIndex >= 0 ? (
          <span
            aria-hidden
            className="pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 rounded-full bg-primary/14 ring-1 ring-inset ring-primary/18 transition-transform duration-300 ease-[var(--ease-spring)] motion-reduce:transition-none"
            style={{
              width: `calc((100% - 0.75rem - ${(count - 1) * 0.25}rem) / ${count})`,
              transform: `translateX(calc(${activeIndex} * (100% + 0.25rem)))`,
            }}
          />
        ) : null}
        {items.map((item) => {
          const active = item.href === activeHref;
          const Icon = item.icon;
          const workouts = item.href === "/workouts";

          return (
            <li key={item.href} className="relative z-[1] h-full">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={(event) => onTabClick(item.href, event)}
                className={cn(
                  "flex h-full flex-col items-center justify-center gap-0.5 rounded-full px-2 text-center text-[11px] leading-tight tracking-[-0.01em] transition-[color,transform] duration-250 ease-[var(--ease-out-soft)] active:scale-[0.96] motion-reduce:transition-none",
                  active
                    ? "font-semibold text-primary"
                    : "font-medium text-muted-foreground hover:text-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex h-5 items-center justify-center",
                    wiggleHref === item.href && "animate-nav-wiggle",
                  )}
                  onAnimationEnd={() => setWiggleHref(null)}
                >
                  <Icon
                    className={cn(
                      workouts ? "h-3.5 w-6" : "size-4.5",
                      "transition-transform duration-300 ease-[var(--ease-spring)]",
                      active && "scale-110",
                    )}
                  />
                </span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function navActiveHref(
  pathname: string,
  from: string | null,
  gymEnabled: boolean,
): string {
  if (pathname.startsWith("/coach")) {
    return "/coach";
  }
  if (pathname.startsWith("/progress")) {
    if (from === "gym" || from === "workouts") {
      return gymEnabled ? "/workouts" : "/today";
    }
    return "/today";
  }
  if (
    (pathname.startsWith("/today/history") ||
      pathname.startsWith("/today/week")) &&
    from === "settings"
  ) {
    return "/settings";
  }
  if (pathname.startsWith("/settings/formulas")) {
    return gymEnabled ? "/workouts" : "/settings";
  }
  if (
    pathname.startsWith("/settings") ||
    pathname.startsWith("/foods") ||
    pathname.startsWith("/food/") ||
    pathname.startsWith("/packs/")
  ) {
    return "/settings";
  }
  if (pathname === "/today" || pathname.startsWith("/today/")) {
    return "/today";
  }
  if (pathname === "/workouts" || pathname.startsWith("/workouts/")) {
    return gymEnabled ? "/workouts" : "/today";
  }
  return "/today";
}
