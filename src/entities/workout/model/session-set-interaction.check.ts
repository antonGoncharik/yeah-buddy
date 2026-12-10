import type { SetDraft } from "./session-set-drafts";
import { commitSessionSet } from "./session-set-interaction";
import type { SessionDetail, WorkoutSet } from "./types/session";

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

function workSet(
  id: string,
  sessionExerciseId: string,
  completed = false,
): WorkoutSet {
  return {
    id,
    user_id: "user",
    session_exercise_id: sessionExerciseId,
    set_type: "work",
    set_number: 1,
    planned_weight: 80,
    planned_reps: 5,
    planned_reps_to: null,
    planned_seconds: null,
    planned_rir: 2,
    actual_weight: completed ? 80 : null,
    actual_reps: completed ? 5 : null,
    actual_seconds: null,
    actual_rir: completed ? 2 : null,
    is_completed: completed,
    logged: completed,
    created_at: "2026-12-10T00:00:00.000Z",
  };
}

const draft: SetDraft = { weight: "80", reps: "5", seconds: "", rir: "2" };

function row(
  id: string,
  sets: WorkoutSet[],
): SessionDetail["exercises"][number] {
  return { id, sets } as SessionDetail["exercises"][number];
}

export default (async () => {
  const closed = { value: false };
  const focused: string[] = [];
  const rested: string[] = [];
  const marks: Array<{ id: string; completed: boolean }> = [];

  await commitSessionSet({
    set: workSet("set-a", "sx-a"),
    exerciseId: "lift-a",
    sessionExerciseId: "sx-a",
    draft,
    pairs: {},
    exercises: [row("sx-a", [workSet("set-a", "sx-a")])],
    marking: { current: new Set() },
    markSet: async (id, patch) => {
      marks.push({ id, completed: patch.is_completed });
      return true;
    },
    closeEditor: () => {
      closed.value = true;
    },
    focusSet: (id) => {
      focused.push(id);
    },
    startRest: (id) => {
      rested.push(id);
    },
  });

  assertEqual(marks, [{ id: "set-a", completed: true }], "saves the draft");
  assertEqual(closed.value, true, "closes the editor");
  assertEqual(rested, ["lift-a"], "starts rest");
  assertEqual(focused, [], "does not open the next editor");

  const skipped = { closed: false, rested: 0 };
  await commitSessionSet({
    set: workSet("set-empty", "sx-a"),
    exerciseId: "lift-a",
    sessionExerciseId: "sx-a",
    draft: { weight: "80", reps: "", seconds: "", rir: "" },
    pairs: {},
    exercises: [row("sx-a", [workSet("set-empty", "sx-a")])],
    marking: { current: new Set() },
    markSet: async () => true,
    closeEditor: () => {
      skipped.closed = true;
    },
    focusSet: () => {},
    startRest: () => {
      skipped.rested += 1;
    },
  });
  assertEqual(skipped, { closed: false, rested: 0 }, "blank reps stay open");

  const partner = {
    focused: [] as string[],
    rested: [] as string[],
    closed: false,
  };
  const setA = workSet("set-a2", "sx-1");
  const setB = workSet("set-b2", "sx-2");
  await commitSessionSet({
    set: setA,
    exerciseId: "lift-a",
    sessionExerciseId: "sx-1",
    draft,
    pairs: { "sx-1": "sx-2", "sx-2": "sx-1" },
    exercises: [row("sx-1", [setA]), row("sx-2", [setB])],
    marking: { current: new Set() },
    markSet: async () => true,
    closeEditor: () => {
      partner.closed = true;
    },
    focusSet: (id) => {
      partner.focused.push(id);
    },
    startRest: (id) => {
      partner.rested.push(id);
    },
  });
  assertEqual(partner.focused, ["set-b2"], "superset moves to the partner");
  assertEqual(partner.rested, [], "superset first half does not rest");
  assertEqual(partner.closed, false, "superset keeps an editor open");

  console.log("session set commit ok");
})();
