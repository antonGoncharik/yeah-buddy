"use client";

import { formatIsoDate } from "@/entities/day";
import type { UserSex } from "@/entities/user";
import type {
  MuscleBodyView,
  MuscleCell,
  MuscleDisplayMode,
  MuscleId,
} from "@/entities/workout";
import { unmappedExerciseLine } from "@/entities/workout";
import { Segmented } from "@/shared/ui/segmented";
import { MuscleBodyFigure } from "@/widgets/workout";
import { useMuscleViewSwipe } from "./use-muscle-view-swipe";

export function MuscleScreenFigurePanel({
  since,
  until,
  muscles,
  view,
  setView,
  selectedId,
  displayMode,
  onSelect,
  figureSex,
  unmappedCount,
}: {
  since: string;
  until: string;
  muscles: MuscleCell[];
  view: MuscleBodyView;
  setView: (view: MuscleBodyView) => void;
  selectedId: MuscleId | null;
  displayMode: MuscleDisplayMode;
  onSelect: (id: MuscleId) => void;
  figureSex: UserSex | null;
  unmappedCount: number;
}) {
  const swipe = useMuscleViewSwipe(setView);

  return (
    <div className="card-surface flex flex-col gap-3.5 px-4 py-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium tracking-tight text-muted-foreground">
          {formatIsoDate(since, "d MMM")} — {formatIsoDate(until, "d MMM")}
        </p>
        <div className="sm:hidden">
          <Segmented
            value={view}
            options={[
              { id: "front", label: "Спереди" },
              { id: "back", label: "Сзади" },
            ]}
            onChange={setView}
          />
        </div>
      </div>

      <div className="surface-inset hidden w-full items-start justify-center gap-3 px-2 py-3 sm:flex">
        <div className="flex min-w-0 flex-1 flex-col items-center gap-1">
          <span className="text-xs font-medium text-muted-foreground">
            Спереди
          </span>
          <MuscleBodyFigure
            view="front"
            muscles={muscles}
            selectedId={selectedId}
            displayMode={displayMode}
            onSelect={onSelect}
            figureSex={figureSex}
            zoomable
            className="max-w-full"
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col items-center gap-1">
          <span className="text-xs font-medium text-muted-foreground">
            Сзади
          </span>
          <MuscleBodyFigure
            view="back"
            muscles={muscles}
            selectedId={selectedId}
            displayMode={displayMode}
            onSelect={onSelect}
            figureSex={figureSex}
            zoomable
            className="max-w-full"
          />
        </div>
      </div>

      <div
        className="surface-inset px-2 py-3 sm:hidden"
        onTouchStart={swipe.onTouchStart}
        onTouchEnd={swipe.onTouchEnd}
      >
        <MuscleBodyFigure
          view={view}
          muscles={muscles}
          selectedId={selectedId}
          displayMode={displayMode}
          onSelect={onSelect}
          figureSex={figureSex}
          zoomable
        />
      </div>

      <p className="text-center text-xs text-muted-foreground">
        Нажми на мышцу. Кнопки или щипок двумя пальцами — крупнее, потом можно
        двигать.
      </p>
      {unmappedCount > 0 ? (
        <p className="text-center text-xs text-muted-foreground">
          {unmappedExerciseLine(unmappedCount)}
        </p>
      ) : null}
    </div>
  );
}
