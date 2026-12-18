"use client";

import { useEffect, useState } from "react";
import { DIARY_RANGE_OPTIONS } from "@/entities/day";
import { readSettingsPayload } from "@/entities/user";
import { REVIEW_LABEL, STRENGTH_LABEL } from "@/entities/workout";
import { peekJson } from "@/shared/api";
import {
  AI_REVIEW_EMPTY,
  AI_REVIEW_NO_KEY,
  AI_REVIEW_QUOTA,
} from "@/shared/lib/core";
import { AppHeader } from "@/shared/ui/app-header";
import { Button } from "@/shared/ui/button";
import {
  BarbellDoodle,
  DumbbellDoodle,
  MealDayDoodle,
} from "@/shared/ui/doodles";
import { NavRow } from "@/shared/ui/nav-row";
import { ScreenError, ScreenLoading } from "@/shared/ui/screen-status";
import { Segmented } from "@/shared/ui/segmented";
import { WeekProgressShare } from "@/widgets/share";
import { ReviewFactsCard } from "./review-facts-card";
import { ReviewTextCard } from "./review-text-card";
import { useReviewScreen } from "./use-review-screen";
import { WeeklyCheckCard } from "./weekly-check-card";

export function ReviewScreen() {
  const [gymEnabled, setGymEnabled] = useState(true);

  useEffect(() => {
    const settings = readSettingsPayload(peekJson("/api/settings"));
    if (settings) {
      setGymEnabled(settings.gym_enabled);
    }
  }, []);

  const {
    backHref,
    from,
    range,
    snapshot,
    loading,
    writing,
    error,
    brief,
    review,
    previous,
    empty,
    load,
    writeReview,
    changeRange,
    openedAt,
  } = useReviewScreen();

  return (
    <div className="flex flex-col gap-4">
      <AppHeader title={REVIEW_LABEL} backHref={backHref} />

      <div className="screen-pad-x flex flex-col gap-4 pb-4">
        <div className="animate-rise">
          <Segmented
            value={range}
            options={DIARY_RANGE_OPTIONS}
            onChange={changeRange}
          />
        </div>

        {loading ? <ScreenLoading /> : null}

        {!loading && error && !brief ? (
          <ScreenError message={error} onRetry={() => void load(range)} />
        ) : null}

        {!loading && brief ? (
          <>
            <WeeklyCheckCard brief={brief} />
            <ReviewFactsCard
              brief={brief}
              showGym={gymEnabled}
              gymFirst={from === "workouts" || from === "gym"}
              afterOverview={
                <>
                  {review ? (
                    <ReviewTextCard
                      key={review.written_at}
                      review={review}
                      defaultOpen={openedAt === review.written_at}
                    />
                  ) : null}
                  {previous ? (
                    <ReviewTextCard
                      review={previous}
                      label="Прошлый раз"
                      muted
                    />
                  ) : null}
                  {error ? (
                    <p className="text-base leading-snug text-destructive">
                      {error}
                    </p>
                  ) : null}
                  {empty ? (
                    <p className="text-base text-muted-foreground">
                      {AI_REVIEW_EMPTY}
                    </p>
                  ) : (
                    <>
                      {brief.coverage === "thin" ? (
                        <p className="text-sm text-muted-foreground">
                          Записей мало — разбор будет короче.
                        </p>
                      ) : null}
                      {snapshot?.configured &&
                      (snapshot.remaining == null || snapshot.remaining > 0) ? (
                        <Button
                          type="button"
                          className="h-14 w-full text-lg"
                          disabled={writing}
                          onClick={() => void writeReview()}
                        >
                          {writing
                            ? "Разбираю…"
                            : review
                              ? "Разобрать ещё раз"
                              : "Разбор от ИИ"}
                        </Button>
                      ) : snapshot?.configured ? (
                        <p className="text-base text-muted-foreground">
                          {AI_REVIEW_QUOTA}
                        </p>
                      ) : (
                        <p className="text-base text-muted-foreground">
                          {AI_REVIEW_NO_KEY}
                        </p>
                      )}
                    </>
                  )}
                </>
              }
            />

            <WeekProgressShare tone="card" />

            <section className="card-surface animate-rise divide-y divide-border/35 px-4 py-1">
              <NavRow
                href="/progress/ask?from=progress"
                title="Спросить"
                hint="Вопрос по дневнику и залу"
                icon={<MealDayDoodle />}
              />
              <NavRow
                href="/today/history"
                title="История еды"
                hint="БЖУ и вес по дням"
                icon={<MealDayDoodle />}
              />
              {gymEnabled ? (
                <NavRow
                  href="/workouts/history"
                  title="История тренировок"
                  hint="Какие были занятия"
                  icon={<DumbbellDoodle />}
                />
              ) : null}
              {gymEnabled ? (
                <NavRow
                  href="/workouts/progress"
                  title={STRENGTH_LABEL}
                  hint="Как менялись за 90 или 180 дней"
                  icon={<BarbellDoodle />}
                />
              ) : null}
            </section>
          </>
        ) : null}
      </div>
    </div>
  );
}
