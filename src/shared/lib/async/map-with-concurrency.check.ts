import { mapWithConcurrency } from "./map-with-concurrency";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

export default (async () => {
  let ran = false;
  await mapWithConcurrency([], 4, async () => {
    ran = true;
  });
  assertEqual(ran, false, "empty list does no work");

  const seen: number[] = [];
  let active = 0;
  let peak = 0;
  await mapWithConcurrency([1, 2, 3, 4, 5], 2, async (item) => {
    active += 1;
    peak = Math.max(peak, active);
    await Promise.resolve();
    seen.push(item);
    active -= 1;
  });
  assertEqual(
    seen.slice().sort((left, right) => left - right),
    [1, 2, 3, 4, 5],
    "every item",
  );
  assertEqual(peak, 2, "concurrency cap");

  const single: number[] = [];
  await mapWithConcurrency([7, 8], 0, async (item) => {
    single.push(item);
  });
  assertEqual(single, [7, 8], "zero concurrency still runs one at a time");
})();
