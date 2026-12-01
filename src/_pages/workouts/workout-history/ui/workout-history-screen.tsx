"use client";

import { HISTORY_RANGE_OPTIONS } from "@/entities/day";
import {
  SESSION_HISTORY_EMPTY,
  SESSION_HISTORY_EMPTY_HINT,
} from "@/shared/lib/core";
import { AppHeader } from "@/shared/ui/app-header";
import { Button } from "@/shared/ui/button";
import { DumbbellDoodle } from "@/shared/ui/doodles";
import { EmptyNote } from "@/shared/ui/empty-note";
import { ScreenError, ScreenLoading } from "@/shared/ui/screen-status";
import { Segmented } from "@/shared/ui/segmented";
import { useWorkoutHistoryScreen } from "./use-workout-history-screen";
import { WorkoutHistoryNavLinks } from "./workout-history-nav-links";
import { WorkoutHistoryRow } from "./workout-history-row";
import { WorkoutHistoryStats } from "./workout-history-stats";

export function WorkoutHistoryScreen() {
  const screen = useWorkoutHistoryScreen();

  return (
    <div className="flex flex-col gap-4">
      <AppHeader title="История тренировок" backHref="/workouts" />

      <div className="screen-pad-x flex flex-col gap-5 pb-4">
        {screen.loading ? <ScreenLoading /> : null}

        {!screen.loading && screen.error && screen.items.length === 0 ? (
          <ScreenError
            message={screen.error}
            onRetry={() => void screen.load()}
          />
        ) : null}

        {!screen.loading && !screen.error && screen.items.length === 0 ? (
          <EmptyNote
            icon={<DumbbellDoodle className="h-5 w-10" />}
            title={SESSION_HISTORY_EMPTY}
            hint={SESSION_HISTORY_EMPTY_HINT}
          />
        ) : null}

        {!screen.loading && screen.showRange ? (
          <div className="animate-rise">
            <Segmented
              value={screen.range}
              options={HISTORY_RANGE_OPTIONS}
              onChange={screen.setRange}
            />
          </div>
        ) : null}

        {screen.showStats ? (
          <WorkoutHistoryStats
            days={screen.rangeDays}
            stats={screen.stats}
            from={screen.from}
            to={screen.today}
            dates={screen.windowed.map((item) => item.session.session_date)}
          />
        ) : null}

        {!screen.loading &&
        screen.items.length > 0 &&
        screen.listed.length === 0 ? (
          <p className="py-8 text-center text-muted-foreground">
            За эти дни зала не было.
          </p>
        ) : null}

        {!screen.loading && screen.groups.length > 0 ? (
          <div className="animate-rise flex flex-col gap-6">
            {screen.groups.map((group) => (
              <section key={group.key} className="flex flex-col gap-2">
                <h2 className="px-1 text-sm font-medium capitalize text-muted-foreground">
                  {group.label}
                </h2>
                <ul className="card-surface divide-y divide-border/35 px-4 py-1">
                  {group.items.map((item) => (
                    <li key={item.session.id}>
                      <WorkoutHistoryRow item={item} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        ) : null}

        {!screen.loading && screen.items.length > 0 ? (
          <Button
            type="button"
            variant="secondary"
            className="h-12 text-base"
            onClick={() => {
              window.location.assign("/api/sessions/export");
            }}
          >
            Скачать CSV
          </Button>
        ) : null}

        {screen.needsMore ? (
          <Button
            type="button"
            variant="ghost"
            className="h-12 text-base"
            disabled={screen.loadingMore}
            onClick={() => {
              if (screen.nextBefore) {
                void screen.load(screen.nextBefore);
              }
            }}
          >
            {screen.loadingMore ? "Загрузка…" : "Ещё"}
          </Button>
        ) : null}

        {screen.showStats ? <WorkoutHistoryNavLinks /> : null}
      </div>
    </div>
  );
}
