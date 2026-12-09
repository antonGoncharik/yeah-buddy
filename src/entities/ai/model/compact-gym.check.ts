import type {
  ExerciseProgress,
  RecentWorkoutSession,
  StrengthProgress,
} from "@/entities/workout/@x/ai";

import {
  compactFeels,
  compactMaxes,
  compactSessions,
  sessionNotes,
  weakTemplates,
} from "./compact-gym";
import { USER_INPUT_BEGIN } from "./user-input";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

function recent(
  patch: Partial<RecentWorkoutSession["session"]> & {
    template_name?: string | null;
    plan_hit?: number;
    plan_total?: number;
    close_kind?: RecentWorkoutSession["close_kind"];
    summary?: string | null;
  },
): RecentWorkoutSession {
  return {
    session: {
      id: "s",
      user_id: "u",
      session_date: patch.session_date ?? "2026-09-10",
      macro_cycle_id: null,
      phase_id: null,
      workout_type: patch.workout_type ?? "dynamic",
      template_id: null,
      status: patch.status ?? "completed",
      note: patch.note ?? null,
      feel: patch.feel ?? null,
      created_at: "",
    },
    template_name: patch.template_name ?? "Жим",
    summary: patch.summary ?? null,
    plan_hit: patch.plan_hit ?? 4,
    plan_total: patch.plan_total ?? 4,
    close_kind: patch.close_kind ?? "edited",
  };
}

const sessions = compactSessions(
  [
    recent({
      session_date: "2026-09-10",
      close_kind: "as_planned",
      feel: "easy",
    }),
    recent({ session_date: "2026-08-01" }),
    recent({ session_date: "2026-09-11", status: "planned" }),
    recent({
      session_date: "2026-09-12",
      status: "skipped",
      template_name: "  ",
      workout_type: "static",
    }),
  ],
  "2026-09-01",
  "2026-09-30",
);
assertEqual(
  sessions.map((item) => item.date),
  ["2026-09-10", "2026-09-12"],
  "window and status",
);
assertEqual(sessions[0]?.as_planned, true, "as planned");
assertEqual(sessions[1]?.name, "На время", "blank template uses the kind");
assertEqual(
  compactFeels(sessions),
  { easy: 1, close: 0, miss: 0 },
  "skipped feel is ignored",
);

assertEqual(
  weakTemplates([
    recent({ template_name: "Тяга", plan_hit: 1, plan_total: 4 }),
    recent({ template_name: "Жим", plan_hit: 1, plan_total: 2 }),
  ]),
  ["Тяга"],
  "weak needs three sets and a low hit rate",
);

const notes = sessionNotes([
  {
    date: "2026-09-10",
    name: "Жим",
    status: "completed",
    kind: "dynamic",
    plan_hit: 1,
    plan_total: 1,
    as_planned: false,
    note: `  ${"а".repeat(200)}  `,
    feel: null,
    work: null,
  },
]);
assertEqual(notes.length, 1, "one note");
assertEqual(
  notes[0]?.note.startsWith(USER_INPUT_BEGIN),
  true,
  "note is wrapped",
);
assertEqual(notes[0]?.note.includes("…"), true, "long note is clipped");

function progress(name: string, percent: number | null): ExerciseProgress {
  return {
    exercise_id: name,
    name,
    category: "base",
    current_weight: 110,
    start_weight: 100,
    delta: 10,
    percent,
    current_relative: null,
    start_relative: null,
    relative_percent: null,
    current_tonnage: null,
    start_tonnage: null,
    tonnage_delta: null,
    tonnage_percent: null,
    points: [],
    from_work: true,
  };
}

const maxes = compactMaxes({
  exercises: [
    progress("Жим", 6),
    progress("Тяга", 0.2),
    progress("Планка", null),
  ],
  grown_count: 0,
  avg_percent: null,
  avg_relative_percent: null,
  weights: [],
  circle_size: 0,
  sessions: [],
} satisfies StrengthProgress);
assertEqual(
  maxes.grown.map((item) => item.name),
  ["Жим"],
  "grown max",
);
assertEqual(
  maxes.stalled.map((item) => item.name),
  ["Тяга"],
  "stalled max",
);
assertEqual(maxes.grown[0]?.category, "База", "category label");
assertEqual(maxes.grownCount, 1, "grown count");
