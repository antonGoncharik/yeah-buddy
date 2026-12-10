"use client";

import type { Dispatch, SetStateAction } from "react";
import { useRef } from "react";
import type { SessionDetail, SetDraft, WorkoutSet } from "@/entities/workout";
import { supersetBadges } from "@/entities/workout";
import { SortableList } from "@/shared/ui/sortable-list";
import { SessionExerciseListEmpty } from "./session-exercise-list-empty";
import { MemoSessionExerciseListRow } from "./session-exercise-list-row";
import { sliceExerciseDrafts } from "./slice-exercise-drafts";
import { useStableOptional } from "./use-stable-handler";

const NO_PAIRS: Record<string, string> = {};

export function SessionExerciseList({
  detail,
  busy,
  canEditSets,
  openSetIds,
  warmupOpen,
  drafts,
  setOpenSetIds,
  setWarmupOpen,
  setDrafts,
  onRemove,
  onSwap,
  onOfferTemplate,
  onReorder,
  onToggleSet,
  onLogSet,
  onLogPlan,
  onAddSet,
  onDropSet,
  pairs,
  onPair,
  markTests = false,
}: {
  detail: SessionDetail;
  busy: boolean;
  canEditSets: boolean;
  openSetIds: string[];
  warmupOpen: Record<string, boolean>;
  drafts: Record<string, SetDraft>;
  setOpenSetIds: Dispatch<SetStateAction<string[]>>;
  setWarmupOpen: Dispatch<SetStateAction<Record<string, boolean>>>;
  setDrafts: Dispatch<SetStateAction<Record<string, SetDraft>>>;
  onRemove: (sessionExerciseId: string) => void;
  onSwap?: (sessionExerciseId: string, exerciseId: string) => Promise<boolean>;
  onOfferTemplate?: (offer: {
    fromExerciseId: string;
    exerciseId: string;
    name: string;
  }) => void;
  onReorder?: (exerciseIds: string[]) => void;
  onToggleSet?: (set: WorkoutSet, exerciseId: string) => void;
  onLogSet?: (
    set: WorkoutSet,
    sessionExerciseId: string,
    draft: SetDraft,
  ) => void;
  onLogPlan?: (exerciseId: string) => void;
  onAddSet?: (sessionExerciseId: string) => void;
  onDropSet?: (setId: string) => void;
  pairs?: Record<string, string>;
  onPair?: (exerciseId: string, nextExerciseId: string) => void;
  markTests?: boolean;
}) {
  const draftCache = useRef(new Map());
  const stableRemove = useStableOptional(onRemove);
  const stableSwap = useStableOptional(onSwap);
  const stableOffer = useStableOptional(onOfferTemplate);
  const stableToggle = useStableOptional(onToggleSet);
  const stableLog = useStableOptional(onLogSet);
  const stableLogPlan = useStableOptional(onLogPlan);
  const stableAdd = useStableOptional(onAddSet);
  const stableDrop = useStableOptional(onDropSet);
  const stablePair = useStableOptional(onPair);
  const session = detail.session;
  const canReorder =
    Boolean(onReorder) && canEditSets && openSetIds.length === 0;

  if (detail.exercises.length === 0) {
    return <SessionExerciseListEmpty detail={detail} />;
  }

  const currentId =
    session.status === "planned"
      ? (detail.exercises.find((row) =>
          row.sets.some((set) => set.set_type === "work" && !set.is_completed),
        )?.id ?? null)
      : null;
  const badges = supersetBadges(detail.exercises, pairs ?? NO_PAIRS);

  return (
    <section className="card-surface animate-rise overflow-x-clip">
      <SortableList
        items={detail.exercises}
        inlineHandle
        disabled={busy || !canReorder}
        onReorder={(next) => onReorder?.(next.map((item) => item.id))}
        renderItem={(item, index) => (
          <MemoSessionExerciseListRow
            item={item}
            index={index}
            detail={detail}
            session={session}
            pairs={pairs}
            currentId={currentId}
            busy={busy}
            canEditSets={canEditSets}
            openSetIds={openSetIds}
            warmupOpen={warmupOpen}
            drafts={sliceExerciseDrafts(
              draftCache.current,
              item.id,
              item.sets,
              drafts,
            )}
            setOpenSetIds={setOpenSetIds}
            setWarmupOpen={setWarmupOpen}
            setDrafts={setDrafts}
            onRemove={stableRemove}
            onSwap={stableSwap}
            onOfferTemplate={stableOffer}
            onToggleSet={stableToggle}
            onLogSet={stableLog}
            onLogPlan={stableLogPlan}
            onAddSet={stableAdd}
            onDropSet={stableDrop}
            onPair={stablePair}
            supersetBadge={badges[item.id] ?? null}
            markTests={markTests}
          />
        )}
      />
    </section>
  );
}
