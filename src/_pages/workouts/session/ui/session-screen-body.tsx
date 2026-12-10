"use client";

import type { Dispatch, SetStateAction } from "react";
import { calendarToday } from "@/entities/day";
import { SKIP_SESSION_LABEL } from "@/entities/nutrition";
import { heaviestWorkLift } from "@/entities/share";
import type { SessionDetail, WorkoutSession } from "@/entities/workout";
import { sessionClosedCircle, sessionDetailBeat } from "@/entities/workout";
import { SessionAddExercise } from "./session-add-exercise";
import { SessionCompletedPanel } from "./session-completed-panel";
import { SessionExerciseList } from "./session-exercise-list";
import { SessionMissingMaxes } from "./session-missing-maxes";
import { SessionMissingTracks } from "./session-missing-tracks";
import { SessionNoteField } from "./session-note-field";
import { sessionPlanChipClass } from "./session-plan-chip";
import { SessionScreenPlannedTools } from "./session-screen-planned-tools";
import { useSessionExerciseListHandlers } from "./use-session-exercise-list-handlers";
import type { SessionScreenModel } from "./use-session-screen";

export function SessionScreenBody({
  screen,
  session,
  detail,
  pairs,
  setPairs,
  onOfferTemplate,
  startRest,
}: {
  screen: SessionScreenModel;
  session: WorkoutSession;
  detail: SessionDetail;
  pairs: Record<string, string>;
  setPairs: Dispatch<SetStateAction<Record<string, string>>>;
  onOfferTemplate: (offer: {
    fromExerciseId: string;
    exerciseId: string;
    name: string;
  }) => void;
  startRest: (exerciseId: string) => void;
}) {
  const {
    busy,
    canEditSets,
    note,
    setNote,
    saveNote,
    saveFeel,
    raiseMaxes,
    cancelToday,
    correcting,
    setCorrecting,
    abovePlan,
    nextName,
    phaseHint,
    holdHint,
    completedSessions,
    lastCompletedBefore,
    phaseCircle,
    phaseId,
    easeWeek,
    easeWeekNow,
    openSetIds,
    setOpenSetIds,
    warmupOpen,
    setWarmupOpen,
    drafts,
    setDrafts,
    removeExercise,
    reorderExercises,
    saveMissingMaxes,
    saveMissingTracks,
    markSet,
    addExercise,
    addWorkSet,
    dropWorkSet,
    swapExercise,
    easeSession,
    shortenSession,
    error,
  } = screen;

  const listHandlers = useSessionExerciseListHandlers({
    session,
    detail,
    correcting,
    drafts,
    setDrafts,
    setOpenSetIds,
    pairs,
    setPairs,
    markSet,
    addWorkSet,
    dropWorkSet,
    startRest,
  });

  return (
    <>
      {session.status === "planned" || session.status === "skipped" ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {session.status === "planned" ? (
            <SessionScreenPlannedTools
              sessionId={session.id}
              detail={detail}
              busy={busy}
              onEase={easeSession}
              onShorten={shortenSession}
              onPairsApplied={setPairs}
            />
          ) : null}
          <button
            type="button"
            className={sessionPlanChipClass}
            disabled={busy}
            onClick={() => void cancelToday()}
          >
            {busy ? "Убираю…" : SKIP_SESSION_LABEL}
          </button>
        </div>
      ) : null}

      {session.status === "planned" && detail.missing_maxes.length > 0 ? (
        <SessionMissingMaxes
          exercises={detail.missing_maxes}
          busy={busy}
          onSave={saveMissingMaxes}
        />
      ) : null}

      {session.status === "planned" && detail.missing_tracks.length > 0 ? (
        <SessionMissingTracks
          exercises={detail.missing_tracks}
          busy={busy}
          onSave={saveMissingTracks}
        />
      ) : null}

      <SessionExerciseList
        detail={detail}
        busy={busy}
        canEditSets={canEditSets}
        openSetIds={openSetIds}
        warmupOpen={warmupOpen}
        drafts={drafts}
        setOpenSetIds={setOpenSetIds}
        setWarmupOpen={setWarmupOpen}
        setDrafts={setDrafts}
        onRemove={(id) => void removeExercise(id)}
        onSwap={swapExercise}
        onOfferTemplate={onOfferTemplate}
        onReorder={
          canEditSets ? (ids) => void reorderExercises(ids) : undefined
        }
        pairs={pairs}
        onToggleSet={listHandlers.onToggleSet}
        onLogSet={listHandlers.onLogSet}
        onLogPlan={listHandlers.onLogPlan}
        onDropSet={listHandlers.onDropSet}
        onAddSet={listHandlers.onAddSet}
        onPair={listHandlers.onPair}
        markTests={phaseCircle?.increases_on_end === true}
      />

      {session.status === "planned" ? (
        <SessionAddExercise
          takenIds={detail.exercises.map((item) => item.exercise_id)}
          disabled={busy}
          onAdd={addExercise}
        />
      ) : null}

      {session.status === "planned" ||
      (session.status === "completed" && correcting) ||
      note.trim() !== "" ? (
        <SessionNoteField
          note={note}
          busy={busy}
          canEditSets={canEditSets}
          onChange={setNote}
          onSave={() => void saveNote()}
        />
      ) : null}

      {error ? (
        <p className="text-base leading-snug text-destructive">{error}</p>
      ) : null}

      {session.status === "completed" && !correcting ? (
        <SessionCompletedPanel
          abovePlan={abovePlan}
          nextName={nextName}
          phaseHint={phaseHint}
          holdHint={holdHint}
          feel={session.feel}
          inCycle={Boolean(session.phase_id)}
          raiseOffers={detail.raise_offers}
          completedSessions={completedSessions}
          lastCompletedBefore={lastCompletedBefore}
          sessionDate={session.session_date}
          phaseCircle={phaseCircle}
          beat={sessionDetailBeat(detail)}
          circleOpen={sessionClosedCircle({
            sessionDate: session.session_date,
            today: calendarToday(),
            sessionPhaseId: session.phase_id,
            currentPhaseId: phaseId,
            openedItself: phaseCircle?.opened_itself === true,
          })}
          phaseId={phaseId}
          workLift={heaviestWorkLift(detail.exercises)}
          busy={busy}
          onCorrect={() => setCorrecting(true)}
          onFeel={(feel) => void saveFeel(feel)}
          onRaise={() => raiseMaxes()}
          easeWeek={easeWeek}
          onEase={() => easeWeekNow()}
          sessionExercises={detail.exercises}
        />
      ) : null}
    </>
  );
}
