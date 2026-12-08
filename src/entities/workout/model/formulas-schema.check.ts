import { formulasSchema, legacyFormulasSchema } from "./formulas-schema";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const phase = {
  warmup: [],
  work: [{ percent: 80, reps: 5, seconds: null }],
};
const kind = { base: phase, phases: {} };
const cyclePhase = {
  key: "ramp",
  name: "Разгон",
  skip_warmup: false,
  increase_on_end: true,
};

assertEqual(
  formulasSchema.safeParse({
    dynamic: kind,
    static: kind,
    cycle: [cyclePhase],
  }).success,
  true,
  "a one-phase cycle is accepted",
);
assertEqual(
  formulasSchema.safeParse({
    dynamic: kind,
    static: kind,
    cycle: [{ ...cyclePhase, key: "Ramp" }],
  }).success,
  false,
  "a phase key starts with a lowercase letter",
);
assertEqual(
  formulasSchema.safeParse({
    dynamic: kind,
    static: { base: { warmup: [], work: [] }, phases: {} },
    cycle: [],
  }).success,
  false,
  "work needs one set",
);
assertEqual(
  formulasSchema.safeParse({
    dynamic: kind,
    static: kind,
    cycle: Array.from({ length: 9 }, (_, index) => ({
      ...cyclePhase,
      key: `p${index}`,
    })),
  }).success,
  false,
  "nine phases are too many",
);

assertEqual(
  legacyFormulasSchema.safeParse({
    dynamic: { ramp: phase, volume: phase, peak: phase, deload: phase },
    static: { ramp: phase, volume: phase, peak: phase, deload: phase },
  }).success,
  true,
  "a four-phase legacy plan is accepted",
);

console.log("formulas schema ok");
