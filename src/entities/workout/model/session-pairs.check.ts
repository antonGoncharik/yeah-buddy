import {
  forgetPair,
  nextFocusSetId,
  pairsFromSupersetGroups,
  pairWith,
  pruneSessionPairs,
  shouldStartRestAfterSet,
  supersetBadges,
  toggleTemplateSlotSuperset,
} from "./session-pairs";

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(
      `${label}: got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`,
    );
  }
}

const paired = pairWith({}, "bench", "row");
assertEqual(paired.bench, "row", "bench points at the row");
assertEqual(paired.row, "bench", "the row points back");
assertEqual(forgetPair(paired, "bench"), {}, "unpairing clears both sides");
assertEqual(
  pruneSessionPairs(
    { bench: "row", row: "bench", dead: "curl" },
    new Set(["bench", "row"]),
  ),
  paired,
  "prune drops stale exercise ids",
);

const exercises = [
  {
    id: "bench",
    superset_group: 1,
    sets: [
      { id: "b1", set_type: "work", is_completed: true },
      { id: "b2", set_type: "work", is_completed: false },
    ],
  },
  {
    id: "row",
    superset_group: 1,
    sets: [{ id: "r1", set_type: "work", is_completed: false }],
  },
];
assertEqual(
  nextFocusSetId(exercises, "bench", "b1", "row"),
  "r1",
  "a pair jumps to the other exercise",
);
assertEqual(
  nextFocusSetId(exercises, "bench", "b1", null),
  "b2",
  "alone, the next set is on the same exercise",
);
assertEqual(
  pairsFromSupersetGroups(exercises),
  { bench: "row", row: "bench" },
  "hydrates symmetric pairs from superset_group",
);
assertEqual(
  supersetBadges(exercises, paired),
  { bench: "A1", row: "A2" },
  "assigns A1/A2 badges",
);
assertEqual(
  shouldStartRestAfterSet(exercises, "bench", "b1", "row"),
  false,
  "A1 moves straight to A2 without starting full rest timer",
);
assertEqual(
  shouldStartRestAfterSet(exercises, "row", "r1", "bench"),
  true,
  "A2 starts full rest timer after completing the superset round",
);

const slots = toggleTemplateSlotSuperset(
  [
    { exercise_id: "e1", plan: null, superset_group: null },
    { exercise_id: "e2", plan: null, superset_group: null },
    { exercise_id: "e3", plan: null, superset_group: null },
  ],
  "e1",
);
assertEqual(
  slots.map((s) => s.superset_group),
  [1, 1, null],
  "links e1 and e2 into superset group 1",
);
const unlinked = toggleTemplateSlotSuperset(slots, "e1");
assertEqual(
  unlinked.map((s) => s.superset_group),
  [null, null, null],
  "unlinks superset cleanly",
);
console.log("session pairs ok");
