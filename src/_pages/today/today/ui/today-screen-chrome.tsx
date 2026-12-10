"use client";

import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { useEffect, useRef, useState } from "react";
import type { DayWithMeals } from "@/entities/day";
import {
  isTempId,
  latestWritableDayDate,
  nutritionHistoryHref,
} from "@/entities/day";
import type { DayType } from "@/entities/nutrition";
import { formatKcal } from "@/entities/nutrition";
import { CATCH_UP_TITLE, cn, useHorizontalSwipe } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { AppHeader } from "@/shared/ui/app-header";
import { useDayMood } from "@/shared/ui/day-mood";
import { TodayDateNav } from "./today-date-nav";
import { TodayDatePickerSheet } from "./today-date-picker-sheet";
import { TodayDayHeader } from "./today-day-header";
import { TodayDayMark } from "./today-day-mark";

export function TodayScreenChrome({
  date,
  today,
  writable,
  catchUp,
  viewOnly,
  fromHistory,
  fromSettings,
  contentReady,
  shownDay,
  fact,
  gymEnabled,
  effectiveTraining,
  busy,
  goToDate,
  goBy,
  switchType,
}: {
  date: string;
  today: string;
  writable: boolean;
  catchUp: boolean;
  viewOnly: boolean;
  fromHistory: boolean;
  fromSettings: boolean;
  contentReady: boolean;
  shownDay: DayWithMeals | null;
  fact: { kcal: number; protein: number };
  gymEnabled: boolean;
  effectiveTraining: boolean;
  busy: boolean;
  goToDate: (date: string) => void;
  goBy: (direction: -1 | 1) => void;
  switchType: (dayType: DayType) => Promise<boolean>;
}) {
  const { mood } = useDayMood();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [scrolledPastStrip, setScrolledPastStrip] = useState(false);
  const [chromeSolid, setChromeSolid] = useState(false);
  const pastStrip = useRef(false);
  const chromeSolidRef = useRef(false);
  const titleDate = format(new Date(`${date}T00:00:00`), "d MMMM", {
    locale: ru,
  });
  const canGoForward = date < latestWritableDayDate(today);
  const isFuturePlan = date > today;

  useEffect(() => {
    function onScroll() {
      const next = window.scrollY > 110;
      if (pastStrip.current !== next) {
        pastStrip.current = next;
        setScrolledPastStrip(next);
      }
      const solid = window.scrollY > 8;
      if (chromeSolidRef.current !== solid) {
        chromeSolidRef.current = solid;
        setChromeSolid(solid);
      }
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const headerSwipe = useHorizontalSwipe({
    onSwipeLeft: () => {
      if (canGoForward) {
        haptic("tick");
        goBy(1);
      }
    },
    onSwipeRight: () => {
      haptic("tick");
      goBy(-1);
    },
  });

  const remainingKcal = shownDay ? shownDay.target_kcal - fact.kcal : null;
  const remainingProtein = shownDay
    ? shownDay.target_protein - fact.protein
    : null;
  const showStickyBudget =
    scrolledPastStrip &&
    contentReady &&
    shownDay != null &&
    !viewOnly &&
    remainingKcal != null &&
    remainingProtein != null;

  return (
    <>
      <div
        className={cn("today-chrome", chromeSolid && "today-chrome-scrolled")}
        {...headerSwipe}
      >
        <div className="today-chrome-head">
          <AppHeader
            className="px-0 py-3"
            title={titleDate}
            subtitle={
              viewOnly
                ? "Только просмотр"
                : isFuturePlan
                  ? "План заранее"
                  : catchUp
                    ? CATCH_UP_TITLE
                    : undefined
            }
            backHref={
              fromHistory ? nutritionHistoryHref(fromSettings) : undefined
            }
            titleExpanded={pickerOpen}
            mark={
              mood === "rest" || mood === "training" ? (
                <TodayDayMark training={mood === "training"} />
              ) : null
            }
            onTitleClick={() => {
              haptic("tap");
              setPickerOpen(true);
            }}
            trailing={
              <TodayDateNav
                canGoForward={canGoForward}
                onPrev={() => goBy(-1)}
                onNext={() => goBy(1)}
              />
            }
          />
        </div>
        {showStickyBudget ? (
          <div className="animate-fade flex items-center justify-between gap-2 rounded-xl bg-primary/[0.08] px-2.5 py-1 text-xs">
            <span
              className={cn(
                "font-num font-semibold",
                remainingKcal < 0 ? "text-destructive" : "text-foreground",
              )}
            >
              {remainingKcal < 0
                ? `сверх ${formatKcal(Math.round(-remainingKcal))} ккал`
                : `осталось ${formatKcal(Math.round(remainingKcal))} ккал`}
            </span>
            <span
              className={cn(
                "font-num font-medium",
                remainingProtein <= 0
                  ? "font-semibold text-primary"
                  : "text-muted-foreground",
              )}
            >
              {remainingProtein <= 0
                ? "белок ✓"
                : `Б ${Math.max(0, Math.round(remainingProtein))} г`}
            </span>
          </div>
        ) : null}
        {contentReady && shownDay ? (
          <TodayDayHeader
            date={date}
            today={today}
            writable={writable}
            catchUp={catchUp}
            viewOnly={viewOnly}
            fromHistory={fromHistory}
            isTrainingDay={effectiveTraining}
            busy={busy || isTempId(shownDay.id)}
            switchType={switchType}
            showDayTypeSwitch={gymEnabled}
          />
        ) : null}
      </div>
      {pickerOpen ? (
        <TodayDatePickerSheet
          date={date}
          today={today}
          gymEnabled={gymEnabled}
          onSelect={(next) => {
            setPickerOpen(false);
            if (next !== date) {
              goToDate(next);
            }
          }}
          onCancel={() => setPickerOpen(false)}
        />
      ) : null}
    </>
  );
}
