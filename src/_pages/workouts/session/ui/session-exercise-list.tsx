"use client";

import type { Dispatch, SetStateAction } from "react";
import type { SessionDetail, SetDraft, WorkoutSet } from "@/entities/workout";
import { supersetBadges, testSetId } from "@/entities/workout";
import { haptic } from "@/shared/lib/telegram";
import { SortableList } from "@/shared/ui/sortable-list";
import { SessionExerciseListEmpty } from "./session-exercise-list-empty";
import { SessionExerciseRow } from "./session-exercise-row";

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
  onLogSet?: (set: WorkoutSet, exerciseId: string, draft: SetDraft) => void;
  onLogPlan?: (exerciseId: string) => void;
  onAddSet?: (sessionExerciseId: string) => void;
  onDropSet?: (setId: string) => void;
  pairs?: Record<string, string>;
  onPair?: (exerciseId: string, nextExerciseId: string) => void;
  markTests?: boolean;
}) {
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
  const badges = supersetBadges(detail.exercises, pairs ?? {});

  return (
    <section className="card-surface animate-rise">
      <SortableList
        items={detail.exercises}
        disabled={busy || !canReorder}
        onReorder={(next) => onReorder?.(next.map((item) => item.id))}
        renderItem={(item) => {
          const peak = detail.beats?.peaks.find(
            (row) => row.exercise_id === item.exercise_id,
          );
          const index = detail.exercises.findIndex((row) => row.id === item.id);
          const nextExercise = detail.exercises[index + 1];
          const partner = detail.exercises.find(
            (row) => row.id === pairs?.[item.id],
          );
          const rowOpen =
            item.sets.some((set) => openSetIds.includes(set.id)) ||
            warmupOpen[item.id] === true;
          const quiet = currentId != null && item.id !== currentId && !rowOpen;
          return (
            <SessionExerciseRow
              item={item}
              quiet={quiet}
              compact
              priorPeak={peak?.prior_peak ?? null}
              priorOn={peak?.prior_on ?? null}
              priorE1rm={peak?.prior_e1rm ?? null}
              track={
                detail.tracks.find(
                  (track) => track.exercise_id === item.exercise_id,
                ) ?? null
              }
              openSetIds={openSetIds}
              warmupOpen={warmupOpen[item.id] === true}
              disabled={busy || !canEditSets}
              showActual={session.status === "completed"}
              drafts={drafts}
              onOpenSets={(ids) =>
                setOpenSetIds((current) => {
                  const same =
                    current.length === ids.length &&
                    ids.every((id) => current.includes(id));
                  if (!same) {
                    haptic("tap");
                  }
                  return same ? [] : ids;
                })
              }
              onToggleWarmup={() =>
                setWarmupOpen((current) => ({
                  ...current,
                  [item.id]: current[item.id] !== true,
                }))
              }
              onDraft={(setId, patch) =>
                setDrafts((current) => ({
                  ...current,
                  [setId]: { ...current[setId], ...patch },
                }))
              }
              onRemove={
                session.status === "planned"
                  ? () => onRemove(item.id)
                  : undefined
              }
              onSwap={
                session.status === "planned" && onSwap ? onSwap : undefined
              }
              templateId={session.template_id}
              onOfferTemplate={onOfferTemplate}
              onToggleSet={
                canEditSets && onToggleSet
                  ? (set) => onToggleSet(set, item.exercise_id)
                  : undefined
              }
              onLogSet={
                canEditSets && onLogSet
                  ? (set, draft) => onLogSet(set, item.id, draft)
                  : undefined
              }
              onLogPlan={
                session.status === "planned" && onLogPlan
                  ? () => onLogPlan(item.id)
                  : undefined
              }
              onAddSet={
                session.status === "planned" && onAddSet
                  ? () => onAddSet(item.id)
                  : undefined
              }
              onDropSet={
                session.status === "planned" && onDropSet
                  ? onDropSet
                  : undefined
              }
              testSetId={
                markTests && session.status === "planned"
                  ? testSetId(item.sets)
                  : null
              }
              paired={Boolean(partner)}
              supersetBadge={badges[item.id] ?? null}
              pairName={
                partner
                  ? partner.exercise.short_name || partner.exercise.name
                  : null
              }
              onPair={
                session.status === "planned" &&
                onPair &&
                (partner || nextExercise)
                  ? () => {
                      if (partner) {
                        onPair(item.id, partner.id);
                        return;
                      }
                      if (nextExercise) {
                        onPair(item.id, nextExercise.id);
                      }
                    }
                  : undefined
              }
            />
          );
        }}
      />
    </section>
  );
}
