import {
  convertLegacyKind,
  legacyCycle,
  legacyKeepsFourPhase,
} from "./cycle-legacy";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const ramp = {
  warmup: [],
  work: [{ percent: 80, reps: 5, seconds: null }],
};
const volume = {
  warmup: [],
  work: [{ percent: 70, reps: 8, seconds: null }],
};

assertEqual(
  legacyKeepsFourPhase({ ramp, volume, peak: ramp }),
  true,
  "different work keeps the four phases",
);
assertEqual(
  legacyKeepsFourPhase({ ramp, volume: ramp, peak: ramp }),
  false,
  "the same work collapses",
);
assertEqual(legacyCycle(false).length, 0, "a collapsed plan has no cycle");
assertEqual(
  legacyCycle(true).map((phase) => phase.key),
  ["ramp", "volume", "peak", "deload"],
  "the four keys stay",
);

const collapsed = convertLegacyKind(
  { ramp, volume: ramp, peak: ramp, deload: ramp },
  false,
);
assertEqual(collapsed.base.work[0]?.percent, 80, "the base is the old ramp");
assertEqual(collapsed.phases, {}, "a collapsed kind has no phase map");

console.log("cycle legacy ok");
