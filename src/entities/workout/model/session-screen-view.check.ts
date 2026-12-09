import {
  sessionScreenContentPadding,
  sessionScreenSubtitle,
  sessionScreenTitle,
} from "./session-screen-view";
import type { SessionDetail, WorkoutSession } from "./types/session";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const session: WorkoutSession = {
  id: "s1",
  user_id: "u",
  session_date: "2026-09-19",
  macro_cycle_id: null,
  phase_id: null,
  workout_type: "dynamic",
  template_id: null,
  status: "planned",
  note: null,
  feel: null,
  created_at: "",
};

function detail(patch: Partial<SessionDetail> = {}): SessionDetail {
  return {
    session,
    template: null,
    phase: null,
    exercises: [],
    missing_maxes: [],
    missing_tracks: [],
    tracks: [],
    raise_offers: [],
    beats: null,
    ...patch,
  };
}

assertEqual(sessionScreenTitle(null), "Тренировка", "no session yet");
assertEqual(
  sessionScreenTitle(detail()),
  "Повторы",
  "a dynamic session names its kind",
);
assertEqual(
  sessionScreenTitle(
    detail({
      template: {
        id: "t1",
        user_id: "u",
        name: "Жим",
        kind: "dynamic",
        sort_order: 1,
        is_active: true,
        created_at: "",
        updated_at: "",
      },
    }),
  ),
  "Жим",
  "a template name wins",
);

assertEqual(
  sessionScreenSubtitle(detail(), null)?.startsWith("19 сентября"),
  true,
  "the date is 19 сентября",
);

assertEqual(
  sessionScreenContentPadding(false, 30),
  "flex flex-col gap-5 px-4 pb-4",
  "no sticky footer",
);
assertEqual(
  sessionScreenContentPadding(true, 30).includes("42rem"),
  true,
  "rest still running",
);
assertEqual(
  sessionScreenContentPadding(true, 0).includes("22rem"),
  true,
  "rest finished",
);
assertEqual(
  sessionScreenContentPadding(true, null).includes("12rem"),
  true,
  "no rest timer",
);

console.log("session screen ok");
