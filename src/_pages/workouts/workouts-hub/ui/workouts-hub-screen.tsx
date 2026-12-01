"use client";

import { AppHeader } from "@/shared/ui/app-header";
import { ScreenError } from "@/shared/ui/screen-status";
import { useProgramEditableHint } from "@/widgets/workout";
import { useGuideTip } from "./use-guide-tip";
import { useWorkoutsHub } from "./use-workouts-hub";
import { WorkoutsHubBody } from "./workouts-hub-body";
import { WorkoutsHubSkeleton } from "./workouts-hub-skeleton";

export function WorkoutsHubScreen() {
  const hub = useWorkoutsHub();
  const { todayLabel, loading, error, load } = hub;
  const guideTip = useGuideTip("workouts");
  const editableHint = useProgramEditableHint();
  const showContent = !loading && !error;

  return (
    <div className="flex flex-col gap-4">
      <AppHeader title="Тренировки" subtitle={todayLabel} />

      <div className="screen-pad-x flex flex-col gap-5 pb-4">
        {loading ? <WorkoutsHubSkeleton /> : null}

        {!loading && error ? (
          <ScreenError message={error} onRetry={() => void load()} />
        ) : null}

        {showContent ? (
          <WorkoutsHubBody
            hub={hub}
            guideTip={guideTip}
            editableHint={editableHint}
          />
        ) : null}
      </div>
    </div>
  );
}
