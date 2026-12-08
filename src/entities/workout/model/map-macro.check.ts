import {
  mapMacroCycle,
  parseMacroCycle,
  parsePhaseMax,
  parseWorkoutPhase,
} from "./map-macro";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(parseMacroCycle({ number: 1 }), null, "a cycle needs an id");
const cycle = mapMacroCycle({
  id: "c1",
  number: "2",
  start_date: "2026-09-01T00:00:00Z",
  end_date: "2026-10-01T00:00:00Z",
  status: "paused",
});
assertEqual(cycle.number, 2, "cycle number");
assertEqual(cycle.start_date, "2026-09-01", "start day");
assertEqual(cycle.end_date, "2026-10-01", "end day");
assertEqual(cycle.status, "current", "an unknown cycle status is current");

assertEqual(
  parseWorkoutPhase({ id: "p", phase_type: "" }),
  null,
  "a blank phase drops",
);
const phase = parseWorkoutPhase({
  id: "p",
  phase_type: "peak",
  start_date: "2026-09-01",
  status: "completed",
  sort_order: "3",
});
assertEqual(phase?.phase_type, "peak", "peak stays");
assertEqual(phase?.status, "completed", "completed stays");
assertEqual(phase?.sort_order, 3, "sort order");

const max = parsePhaseMax({
  id: "m",
  max_weight: "102.5",
  source: "manual",
});
assertEqual(max?.max_weight, 102.5, "max weight");
assertEqual(max?.source, "manual", "manual source");
assertEqual(parsePhaseMax({ max_weight: 100 }), null, "a max needs an id");

console.log("map macro ok");
