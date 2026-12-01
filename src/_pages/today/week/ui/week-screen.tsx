"use client";

import { useSearchParams } from "next/navigation";
import { weekHasEntries } from "@/entities/day";
import { consecutiveProteinHits, proteinWeekLine } from "@/entities/nutrition";
import { ReviewCta } from "@/features/ai";
import { WEEK_EMPTY } from "@/shared/lib/core";
import { AppHeader } from "@/shared/ui/app-header";
import { WeekDoodle } from "@/shared/ui/doodles";
import { EmptyNote } from "@/shared/ui/empty-note";
import { FlavorNote } from "@/shared/ui/flavor-note";
import { ScreenError } from "@/shared/ui/screen-status";
import { WeekProgressShare } from "@/widgets/share";
import { useWeekScreen } from "./use-week-screen";
import { WeekDayRow } from "./week-day-row";
import { WeekLoadingSkeleton } from "./week-loading-skeleton";
import { WeekRhythmStrip } from "./week-rhythm-strip";

export function WeekScreen() {
  const fromSettings = useSearchParams().get("from") === "settings";
  const { week, loading, error, load } = useWeekScreen();
  const items = week?.items ?? [];
  const empty = !loading && !error && week != null && !weekHasEntries(items);
  const proteinLine = proteinWeekLine(consecutiveProteinHits(items));

  return (
    <div className="flex flex-col gap-4">
      <AppHeader
        title="Неделя"
        backHref={fromSettings ? "/settings" : "/today"}
      />

      <div className="screen-pad-x flex flex-col gap-4 pb-4">
        {loading ? <WeekLoadingSkeleton /> : null}

        {!loading && error && week == null ? (
          <ScreenError message={error} onRetry={() => void load()} />
        ) : null}

        {!loading && week ? (
          <>
            {empty ? (
              <EmptyNote
                icon={<WeekDoodle className="h-7 w-8" />}
                title={WEEK_EMPTY}
              />
            ) : (
              <>
                <WeekRhythmStrip
                  items={week.items}
                  today={week.today}
                  fromSettings={fromSettings}
                />
                <WeekProgressShare />
                <FlavorNote
                  line={proteinLine}
                  className="px-1 text-muted-foreground"
                />
                <ReviewCta from="week" />
              </>
            )}
            <ul className="card-surface animate-rise divide-y divide-border/35 px-4 py-1.5">
              {week.items.map((item) => (
                <li key={item.date}>
                  <WeekDayRow
                    slot={item}
                    today={week.today}
                    fromSettings={fromSettings}
                  />
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </div>
    </div>
  );
}
