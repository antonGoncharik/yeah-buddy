import {
  clearActionError,
  reportActionError,
  subscribeActionError,
} from "./action-error";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const seen: Array<string | null> = [];
const stop = subscribeActionError((message) => {
  seen.push(message);
});
reportActionError("Не сохранилось.");
clearActionError();
stop();
reportActionError("после отписки");
assertEqual(seen, ["Не сохранилось.", null], "listener hears report and clear");
