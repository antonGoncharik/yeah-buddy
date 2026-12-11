import assert from "node:assert/strict";
import { buildConsistencyGrid } from "./consistency-grid";
import type { ReviewBrief } from "./types";

function makeBrief(
  from: string,
  to: string,
  days: ReviewBrief["nutrition"]["days"],
  sessions: ReviewBrief["gym"]["sessions"],
): Pick<ReviewBrief, "from" | "to" | "nutrition" | "gym"> {
  return {
    from,
    to,
    nutrition: {
      logged: days.length,
      rest: null,
      training: null,
      protein_hit: 0,
      protein_total: 0,
      kcal_hit: 0,
      kcal_total: 0,
      weight: {
        logged: 0,
        start: null,
        end: null,
        delta: null,
        protein_per_kg: null,
        protein_per_kg_target: null,
      },
      energy: null,
      waist: null,
      halves: null,
      days,
      foods: [],
      foods_rest: [],
      foods_training: [],
      meals_rest: [],
      meals_training: [],
    },
    gym: {
      completed: sessions.filter((s) => s.status === "completed").length,
      skipped: sessions.filter((s) => s.status === "skipped").length,
      dynamic: 0,
      static: 0,
      plan_hit: 0,
      plan_total: 0,
      as_planned: 0,
      templates: [],
      weak: [],
      notes: [],
      sessions,
      feels: { easy: 0, close: 0, miss: 0 },
      per_week: null,
      circle_size: 3,
      tonnage: null,
      tonnage_weeks: [],
      records: [],
      rate_halves: null,
      gap_days: null,
    },
  };
}

// 2026-10-05 is Monday, 2026-10-11 is Sunday (1 exact week = 7 days)
const grid = buildConsistencyGrid(
  makeBrief(
    "2026-10-05",
    "2026-10-11",
    [
      {
        date: "2026-10-05",
        training: true,
        protein: 155,
        protein_target: 160,
        fat: 60,
        fat_target: 60,
        carbs: 200,
        carbs_target: 200,
        kcal: 1960,
        kcal_target: 2000,
        weight: null,
        waist: null,
      },
      {
        date: "2026-10-06",
        training: false,
        protein: 152,
        protein_target: 160,
        fat: 55,
        fat_target: 60,
        carbs: 150,
        carbs_target: 160,
        kcal: 1703,
        kcal_target: 1800,
        weight: null,
        waist: null,
      },
      {
        date: "2026-10-07",
        training: false,
        protein: 145,
        protein_target: 160,
        fat: 50,
        fat_target: 60,
        carbs: 140,
        carbs_target: 160,
        kcal: 1590,
        kcal_target: 1800,
        weight: null,
        waist: null,
      },
    ],
    [
      {
        date: "2026-10-05",
        name: "Жим",
        kind: "dynamic",
        status: "completed",
        plan_hit: 3,
        plan_total: 3,
        as_planned: true,
        note: null,
        feel: "close",
        work: null,
      },
      {
        date: "2026-10-08",
        name: "Тяга",
        kind: "dynamic",
        status: "completed",
        plan_hit: 3,
        plan_total: 3,
        as_planned: true,
        note: null,
        feel: "easy",
        work: null,
      },
      {
        date: "2026-10-09",
        name: "Ноги",
        kind: "dynamic",
        status: "skipped",
        plan_hit: 0,
        plan_total: 3,
        as_planned: false,
        note: null,
        feel: null,
        work: null,
      },
    ],
  ),
  true,
);

assert.equal(grid.weeks.length, 1);
assert.equal(grid.totalDays, 7);
assert.equal(grid.bothDays, 1);
assert.equal(grid.proteinDays, 2);
assert.equal(grid.gymDays, 2);
assert.equal(grid.activeDays, 3);
assert.deepEqual(
  grid.weeks[0]?.map((cell) => cell.kind),
  ["both", "protein", "food", "gym", "empty", "empty", "empty"],
);

// Food-only mode hides gym hits
const foodOnly = buildConsistencyGrid(
  makeBrief(
    "2026-10-05",
    "2026-10-11",
    [],
    [
      {
        date: "2026-10-05",
        name: "Жим",
        kind: "dynamic",
        status: "completed",
        plan_hit: 3,
        plan_total: 3,
        as_planned: true,
        note: null,
        feel: "close",
        work: null,
      },
    ],
  ),
  false,
);
assert.equal(foodOnly.gymDays, 0);
assert.equal(foodOnly.weeks[0]?.[0]?.kind, "empty");

console.log("consistency grid ok");
