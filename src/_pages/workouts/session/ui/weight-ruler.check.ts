import {
  readWeightRulerKg,
  weightFromRulerIndex,
  weightRulerIndex,
  weightRulerSpanKg,
} from "./weight-ruler";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(weightRulerSpanKg(0), 200, "an empty bar still has a ruler");
assertEqual(weightRulerSpanKg(170), 210, "the ruler keeps room past the bar");
assertEqual(weightRulerSpanKg(470), 500, "the ruler stops at 500");
assertEqual(weightFromRulerIndex(4), 10, "four steps are 10 kg");
assertEqual(readWeightRulerKg(0, 18, 200), 0, "ruler at rest");
assertEqual(readWeightRulerKg(4 * 18, 18, 200), 10, "each tick is 2.5 kg");
assertEqual(
  readWeightRulerKg(10_000, 18, 200),
  200,
  "the ruler does not run past its end",
);
assertEqual(weightRulerIndex(82.5, 200), 33, "82.5 sits on a tick");
assertEqual(weightRulerIndex(-5, 200), 0, "negative weight parks at zero");

console.log("weight ruler ok");
