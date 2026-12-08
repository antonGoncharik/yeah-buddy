import { readSlotWork, replaceSlotWork } from "./template-slot-work";
import type { SlotLoad } from "./types/plan";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

function assert(condition: boolean, label: string) {
  if (!condition) {
    throw new Error(label);
  }
}

const load: SlotLoad = { type: "feel" };

const template = {
  name: "Ноги",
  exercises: [
    { id: "squat", name: "Присед" },
    { id: "curl", name: "Сгибание" },
  ],
  slots: [
    {
      exercise_id: "squat",
      plan: {
        groups: [
          {
            sets: 3,
            reps: 5,
            reps_to: 8,
            seconds: null,
            load,
          },
        ],
        intensity: null,
        warmup: true,
        note: null,
      },
    },
    {
      exercise_id: "curl",
      plan: {
        groups: [
          {
            sets: 3,
            reps: null,
            reps_to: null,
            seconds: 30,
            load,
          },
        ],
        intensity: null,
        warmup: true,
        note: null,
      },
    },
  ],
};

assertEqual(
  readSlotWork(template.slots[0]),
  { sets: 3, reps: 5 },
  "a single rep group can change",
);
assertEqual(readSlotWork(template.slots[1]), null, "timed work stays put");

const changed = replaceSlotWork(template, "squat", 4, 6);
assert(changed != null && !changed.unchanged, "sets and reps change");
assertEqual(changed?.previousSets, 3, "previous sets stay visible");
assertEqual(changed?.slots[1], template.slots[1], "other slots stay");
assertEqual(changed?.slots[0]?.plan?.groups?.[0]?.reps_to, 8, "range stays");
assertEqual(
  replaceSlotWork(template, "squat", 3, 5)?.unchanged,
  true,
  "the same scheme is not a write",
);
assertEqual(
  replaceSlotWork(template, "curl", 4, 6),
  null,
  "seconds are not reps",
);
assertEqual(
  replaceSlotWork(template, "missing", 4, 6),
  null,
  "unknown exercise",
);

const phased = {
  ...template,
  slots: [
    {
      ...template.slots[0],
      plan: {
        ...template.slots[0].plan,
        phases: {
          volume: template.slots[0].plan?.groups ?? [],
        },
      },
    },
    template.slots[1],
  ],
};
assertEqual(
  replaceSlotWork(phased, "squat", 4, 6),
  null,
  "a phase table is left alone",
);

console.log("template slot work ok");
