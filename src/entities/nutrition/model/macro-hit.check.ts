import {
  CARBS_HIT_RATIO,
  FAT_HIT_RATIO,
  GOAL_BAND_LABELS,
  goalStatus,
  KCAL_HIT_RATIO,
  kcalInGoal,
  kcalOverGoal,
  kcalRoom,
  macroGoalToleranceGrams,
  macroInGoal,
  macroOverGoal,
  macroReached,
  macroRoomGrams,
  macroShortfallGrams,
  metricInGoal,
  PROTEIN_UNDER_RATIO,
  proteinInGoal,
} from "./macro-hit";

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

assert(PROTEIN_UNDER_RATIO === 0.05, "protein floor is -5%");
assert(FAT_HIT_RATIO === 0.15, "fat band is ±15%");
assert(CARBS_HIT_RATIO === 0.15, "carbs band is ±15%");
assert(KCAL_HIT_RATIO === 0.07, "kcal band is ±7%");
assert(GOAL_BAND_LABELS.protein === "≥95%", "protein band label");
assert(GOAL_BAND_LABELS.fat === "±15%", "fat band label");
assert(GOAL_BAND_LABELS.carbs === "±15%", "carbs band label");
assert(GOAL_BAND_LABELS.kcal === "±7%", "kcal band label");

// Protein: ≥95%, no upper penalty
assert(proteinInGoal(150, 150), "protein exact hit");
assert(proteinInGoal(142.5, 150), "protein at -5% floor");
assert(!proteinInGoal(142.4, 150), "protein just below -5% floor");
assert(proteinInGoal(210, 150), "protein surplus is still in goal");
assert(!macroOverGoal(210, 150, "protein"), "protein is never marked over");
assert(goalStatus(210, 150, "protein") === "ok", "protein surplus status ok");
assert(goalStatus(130, 150, "protein") === "under", "protein shortfall status");
assert(!proteinInGoal(100, 0), "protein no target");
assert(!proteinInGoal(0, 120), "protein zero fact");

assert(
  Math.abs(macroGoalToleranceGrams(150, "protein") - 7.5) < 0.001,
  "protein tolerance scales with target",
);

assert(macroReached(142.5, 150, "protein"), "protein -5% counts as reached");
assert(macroReached(180, 160, "protein"), "protein surplus still reached");
assert(!macroReached(142.4, 150, "protein"), "protein below -5% not reached");
assert(!macroReached(0, 160, "protein"), "empty fact is not reached");
assert(!macroReached(10, 0, "protein"), "no target is not reached");

assert(
  macroShortfallGrams(142.5, 150, "protein") === 0,
  "in-band protein shortfall is quiet",
);
assert(
  macroShortfallGrams(130, 150, "protein") === 20,
  "protein shortfall is the full gap to target",
);
assert(
  macroShortfallGrams(180, 150, "protein") === 0,
  "protein surplus has no shortfall",
);

// Fat & carbs: ±15%
assert(macroInGoal(60, 60, "fat"), "fat exact");
assert(macroInGoal(51, 60, "fat"), "fat at -15%");
assert(macroInGoal(69, 60, "fat"), "fat at +15%");
assert(!macroInGoal(50.9, 60, "fat"), "fat below -15%");
assert(!macroInGoal(69.1, 60, "fat"), "fat above +15%");
assert(!macroOverGoal(69, 60, "fat"), "fat +15% is still in band");
assert(macroOverGoal(69.1, 60, "fat"), "fat past +15% is over");
assert(!macroOverGoal(40, 60, "fat"), "fat shortfall is not over");

assert(macroInGoal(170, 200, "carbs"), "carbs at -15%");
assert(macroInGoal(230, 200, "carbs"), "carbs at +15%");
assert(!macroInGoal(169.9, 200, "carbs"), "carbs below -15%");
assert(macroOverGoal(230.1, 200, "carbs"), "carbs above +15%");

assert(
  Math.abs(macroRoomGrams(60, 60, "fat") - 9) < 0.001,
  "fat room reaches +15% edge",
);
assert(macroRoomGrams(75, 60, "fat") < 0, "fat past +15% leaves no room");
assert(macroRoomGrams(10, 0, "carbs") === -10, "missing target leaves no room");

// Calories: ±7%
assert(kcalInGoal(2000, 2000), "kcal exact");
assert(kcalInGoal(1860, 2000), "kcal at -7%");
assert(kcalInGoal(2140, 2000), "kcal at +7%");
assert(!kcalInGoal(1859, 2000), "kcal below -7%");
assert(!kcalInGoal(2141, 2000), "kcal above +7%");
assert(!kcalOverGoal(2140, 2000), "kcal at +7% is not over");
assert(kcalOverGoal(2141, 2000), "kcal above +7% is over");
assert(metricInGoal(2100, 2000, "kcal"), "metricInGoal works for kcal");
assert(
  Math.abs(kcalRoom(2000, 2000) - 140) < 0.001,
  "kcal room reaches +7% edge",
);
assert(goalStatus(1000, 0, "kcal") === "none", "zero target returns none");
