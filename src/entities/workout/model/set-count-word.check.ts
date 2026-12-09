import { setCountWord } from "./set-count-word";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(
  [1, 2, 4, 5, 11, 21, 22].map(setCountWord),
  ["подход", "подхода", "подхода", "подходов", "подходов", "подход", "подхода"],
  "russian set plural",
);
