"use client";

import type { Dispatch, SetStateAction } from "react";
import { memo } from "react";
import type {
  SessionDetail,
  SetDraft,
  WorkoutSession,
  WorkoutSet,
} from "@/entities/workout";
import { testSetId } from "@/entities/workout";
import { haptic } from "@/shared/lib/telegram";
import { SessionExerciseRow } from "./session-exercise-row";

function SessionExerciseListRow({
  item,
  index,
  detail,
  session,
  pairs,
  currentId,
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
  onToggleSet,
  onLogSet,
  onLogPlan,
  onAddSet,
  onDropSet,
  onPair,
  supersetBadge,
  markTests,
}: {
  item: SessionDetail["exercises"][number];
  index: number;
  detail: SessionDetail;
  session: WorkoutSession;
  pairs?: Record<string, string>;
  currentId: string | null;
  busy: boolean;
  canEditSets: boolean;
  openSetIds: string[];
  warmupOpen: Record<string, boolean>;
  drafts: Record<string, SetDraft>;
  setOpenSetIds: Dispatch<SetStateAction<string[]>>;
  setWarmupOpen: Dispatch<SetStateAction<Record<string, boolean>>>;
  setDrafts: Dispatch<SetStateAction<Record<string, SetDraft>>>;
  onRemove?: (sessionExerciseId: string) => void;
  onSwap?: (sessionExerciseId: string, exerciseId: string) => Promise<boolean>;
  onOfferTemplate?: (offer: {
    fromExerciseId: string;
    exerciseId: string;
    name: string;
  }) => void;
  onToggleSet?: (set: WorkoutSet, exerciseId: string) => void;
  onLogSet?: (
    set: WorkoutSet,
    sessionExerciseId: string,
    draft: SetDraft,
  ) => void;
  onLogPlan?: (exerciseId: string) => void;
  onAddSet?: (sessionExerciseId: string) => void;
  onDropSet?: (setId: string) => void;
  onPair?: (exerciseId: string, nextExerciseId: string) => void;
  supersetBadge: string | null;
  markTests: boolean;
}) {
  const peak = detail.beats?.peaks.find(
    (row) => row.exercise_id === item.exercise_id,
  );
  const nextExercise = detail.exercises[index + 1];
  const partner = detail.exercises.find((row) => row.id === pairs?.[item.id]);
  const rowOpen =
    item.sets.some((set) => openSetIds.includes(set.id)) ||
    warmupOpen[item.id] === true;
  const quiet = currentId != null && item.id !== currentId && !rowOpen;
  const planned = session.status === "planned";

  return (
    <SessionExerciseRow
      item={item}
      quiet={quiet}
      compact
      priorPeak={peak?.prior_peak ?? null}
      priorOn={peak?.prior_on ?? null}
      priorE1rm={peak?.prior_e1rm ?? null}
      track={
        detail.tracks.find((track) => track.exercise_id === item.exercise_id) ??
        null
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
      onRemove={planned && onRemove ? () => onRemove(item.id) : undefined}
      onSwap={planned && onSwap ? onSwap : undefined}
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
      onLogPlan={planned && onLogPlan ? () => onLogPlan(item.id) : undefined}
      onAddSet={planned && onAddSet ? () => onAddSet(item.id) : undefined}
      onDropSet={planned && onDropSet ? onDropSet : undefined}
      testSetId={markTests && planned ? testSetId(item.sets) : null}
      paired={Boolean(partner)}
      supersetBadge={supersetBadge}
      pairName={
        partner ? partner.exercise.short_name || partner.exercise.name : null
      }
      onPair={
        planned && onPair && (partner || nextExercise)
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
}

export const MemoSessionExerciseListRow = memo(SessionExerciseListRow);
