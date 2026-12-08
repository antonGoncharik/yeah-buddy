import { createSupabaseServerClient } from "@/shared/lib/supabase/index.server";

import { getSessionOnDate } from "./session-read";
import type { SessionStatus } from "./types/core";

export type SessionBriefExercise = {
  session_exercise_id: string;
  exercise_id: string;
  name: string;
  work_sets: number;
};

export type SessionBrief = {
  session_id: string;
  status: SessionStatus;
  template_id: string | null;
  exercises: SessionBriefExercise[];
};

/** Today's session as stored. Does not create exercises or settings. */
export async function readSessionBrief(
  userId: string,
  date: string,
): Promise<SessionBrief | null> {
  const session = await getSessionOnDate(userId, date);
  if (!session) {
    return null;
  }

  const supabase = createSupabaseServerClient();
  const rows = await supabase
    .from("session_exercises")
    .select("id, exercise_id")
    .eq("user_id", userId)
    .eq("session_id", session.id)
    .order("sort_order", { ascending: true });
  if (rows.error) {
    throw rows.error;
  }

  const sessionExercises = rows.data ?? [];
  const exerciseIds = sessionExercises.map((row) => String(row.exercise_id));
  const sessionExerciseIds = sessionExercises.map((row) => String(row.id));
  const [names, sets] = await Promise.all([
    exerciseIds.length === 0
      ? Promise.resolve({ data: [], error: null })
      : supabase
          .from("exercises")
          .select("id, name")
          .eq("user_id", userId)
          .in("id", exerciseIds),
    sessionExerciseIds.length === 0
      ? Promise.resolve({ data: [], error: null })
      : supabase
          .from("workout_sets")
          .select("session_exercise_id, set_type")
          .eq("user_id", userId)
          .in("session_exercise_id", sessionExerciseIds),
  ]);
  if (names.error) {
    throw names.error;
  }
  if (sets.error) {
    throw sets.error;
  }

  const nameById = new Map(
    (names.data ?? []).map((row) => [String(row.id), String(row.name)]),
  );
  const workSets = new Map<string, number>();
  for (const row of sets.data ?? []) {
    if (row.set_type !== "work") {
      continue;
    }
    const id = String(row.session_exercise_id);
    workSets.set(id, (workSets.get(id) ?? 0) + 1);
  }

  return {
    session_id: session.id,
    status: session.status,
    template_id: session.template_id,
    exercises: sessionExercises.map((row) => {
      const id = String(row.id);
      const exerciseId = String(row.exercise_id);
      return {
        session_exercise_id: id,
        exercise_id: exerciseId,
        name: nameById.get(exerciseId) ?? "Упражнение",
        work_sets: workSets.get(id) ?? 0,
      };
    }),
  };
}
