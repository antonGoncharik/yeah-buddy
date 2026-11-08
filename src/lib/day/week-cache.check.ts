import { peekJson, writeJson } from "@/lib/api-cache";
import type { DayWithMeals } from "@/lib/day/map";
import {
  historyRowFromDay,
  syncWeekCache,
  WEEK_CACHE_URL,
  withWeekDay,
} from "@/lib/day/week-cache";

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(
      `${label}: got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`,
    );
  }
}

const week = {
  today: "2026-11-08",
  items: [
    {
      date: "2026-11-08",
      day: {
        date: "2026-11-08",
        is_training_day: false,
        target_protein: 110,
        target_fat: 55,
        target_carbs: 260,
        target_kcal: 1975,
        body_weight: null,
        waist_cm: null,
        caught_up: false,
        fact_protein: 140,
        fact_fat: 60,
        fact_carbs: 298,
        fact_kcal: 2322,
      },
      session: null,
    },
    {
      date: "2026-11-07",
      day: { date: "2026-11-07", is_training_day: false },
      session: { id: "s1" },
    },
  ],
};

const training = historyRowFromDay({
  date: "2026-11-08",
  is_training_day: true,
  target_protein: 110,
  target_fat: 55,
  target_carbs: 310,
  target_kcal: 2175,
  body_weight: 77,
  waist_cm: null,
  caught_up: false,
  meals: [
    {
      items: [
        { protein: 20, fat: 5, carbs: 30, kcal: 245 },
        { protein: 10, fat: 2, carbs: 12, kcal: 106 },
      ],
    },
  ],
} as DayWithMeals);

assertEqual(training.fact_protein, 30, "week fact sums every item");
assertEqual(training.fact_kcal, 351, "week kcal sums every item");
assertEqual(training.is_training_day, true, "week row keeps the day type");

const patched = withWeekDay(week, "2026-11-08", training) as {
  items: Array<{
    date: string;
    day: { is_training_day: boolean };
    session: unknown;
  }>;
};
assertEqual(
  patched.items[0]?.day.is_training_day,
  true,
  "today flips in the week",
);
assertEqual(patched.items[0]?.day, training, "today row is replaced");
assertEqual(patched.items[1]?.session, { id: "s1" }, "other days stay");
assertEqual(
  withWeekDay(week, "2026-10-01", training),
  null,
  "outside the window",
);

const cleared = withWeekDay(week, "2026-11-07", null) as {
  items: Array<{ day: unknown; session: unknown }>;
};
assertEqual(cleared.items[1]?.day, null, "removed day clears the slot");
assertEqual(
  cleared.items[1]?.session,
  { id: "s1" },
  "session stays on a cleared day",
);

const memory = new Map<string, string>();
const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: {
    getItem(key: string) {
      return memory.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      memory.set(key, value);
    },
    removeItem(key: string) {
      memory.delete(key);
    },
  },
});

try {
  writeJson(WEEK_CACHE_URL, week);
  syncWeekCache("2026-11-08", {
    date: "2026-11-08",
    is_training_day: true,
    target_protein: 110,
    target_fat: 55,
    target_carbs: 310,
    target_kcal: 2175,
    body_weight: null,
    waist_cm: null,
    caught_up: false,
    meals: [{ items: [{ protein: 1, fat: 0, carbs: 0, kcal: 4 }] }],
  } as DayWithMeals);
  const cached = peekJson(WEEK_CACHE_URL) as {
    items: Array<{ day: { is_training_day: boolean; fact_protein: number } }>;
  };
  assertEqual(
    cached.items[0]?.day.is_training_day,
    true,
    "cache stores the new type",
  );
  assertEqual(
    cached.items[0]?.day.fact_protein,
    1,
    "cache stores the new fact",
  );
} finally {
  if (previous) {
    Object.defineProperty(globalThis, "localStorage", previous);
  } else {
    delete (globalThis as { localStorage?: Storage }).localStorage;
  }
}

console.log("week cache ok");
