import type { SetDraft } from "@/entities/workout";
import { sliceExerciseDrafts } from "./slice-exercise-drafts";

function assert(condition: boolean, label: string) {
  if (!condition) {
    throw new Error(label);
  }
}

const bench: SetDraft = { weight: "60", reps: "8", seconds: "", rir: "" };
const row: SetDraft = { weight: "40", reps: "10", seconds: "", rir: "" };
const drafts = { bench, row };
const cache = new Map();
const benchSets = [{ id: "bench" }];
const rowSets = [{ id: "row" }];

const firstBench = sliceExerciseDrafts(cache, "ex-bench", benchSets, drafts);
const firstRow = sliceExerciseDrafts(cache, "ex-row", rowSets, drafts);
const edited = {
  ...drafts,
  bench: { ...bench, weight: "62.5" },
};
const nextBench = sliceExerciseDrafts(cache, "ex-bench", benchSets, edited);
const nextRow = sliceExerciseDrafts(cache, "ex-row", rowSets, edited);

assert(nextRow === firstRow, "untouched exercise keeps its drafts object");
assert(nextRow.row === row, "untouched draft object is the same");
assert(nextBench !== firstBench, "edited exercise gets a new slice");
assert(nextBench.bench?.weight === "62.5", "edited weight is visible");
assert(nextBench.row == null, "slice does not include another exercise");

console.log("exercise draft slice ok");
