import { parseMuscleSnapshot } from "./parse-muscles";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const cell = {
  id: "chest",
  label: "Грудь",
  volume_band: 2,
  sets: 8,
  sets_per_week: 8,
};

assertEqual(parseMuscleSnapshot(null), null, "no payload");
assertEqual(parseMuscleSnapshot({ muscles: [] }), null, "no muscles");
assertEqual(
  parseMuscleSnapshot({ muscles: [{ ...cell, id: "nope" }] }),
  null,
  "an unknown muscle drops the snapshot",
);
assertEqual(
  parseMuscleSnapshot({ muscles: [{ ...cell, volume_band: 5 }] }),
  null,
  "a band outside 0–4 drops the cell",
);

const snapshot = parseMuscleSnapshot({
  horizon_days: 28,
  since: "2026-08-01",
  until: "2026-08-28",
  muscles: [cell, { id: "ghost", volume_band: 1 }],
  hits_by_muscle: {
    chest: [
      { exercise_id: "bench", name: "Жим", last_date: "2026-08-20", sets: 3 },
    ],
    nope: [{ exercise_id: "x" }],
  },
  missed: [{ date: "2026-08-18", muscles: ["chest", "nope"] }],
  insights: ["  держи грудь  ", ""],
  figure_sex: "other",
  completed_sessions: 4,
});

assertEqual(snapshot?.muscles.length, 1, "only a known muscle stays");
assertEqual(snapshot?.muscles[0]?.id, "chest", "chest stays");
assertEqual(snapshot?.muscles[0]?.volume_band, 2, "band stays");
assertEqual(snapshot?.hits_by_muscle.chest?.length, 1, "chest hits stay");
assertEqual(snapshot?.hits_by_muscle.chest?.[0]?.name, "Жим", "hit name");
assertEqual(
  "nope" in (snapshot?.hits_by_muscle ?? {}),
  false,
  "unknown hit key drops",
);
assertEqual(
  snapshot?.missed[0]?.muscles,
  ["chest"],
  "unknown missed muscle drops",
);
assertEqual(snapshot?.insights, ["держи грудь"], "blank insights drop");
assertEqual(snapshot?.figure_sex, null, "an unknown figure sex is empty");
assertEqual(snapshot?.completed_sessions, 4, "completed sessions stay");

console.log("parse muscles ok");
