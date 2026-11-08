"use client";

import type { SessionEditBridge } from "./session-edit-bridge";
import { useSessionExerciseEdits } from "./use-session-exercise-edits";
import { useSessionFlowEdits } from "./use-session-flow-edits";
import { useSessionSetEdits } from "./use-session-set-edits";

export function useSessionEdits(bridge: SessionEditBridge) {
  const sets = useSessionSetEdits(bridge);
  const exercises = useSessionExerciseEdits(bridge);
  const flow = useSessionFlowEdits(bridge);

  return {
    ...flow,
    ...exercises,
    ...sets,
  };
}
