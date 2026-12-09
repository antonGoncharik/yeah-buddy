import {
  applyTelegramCloseGuard,
  bindTelegramCloseGuard,
  type TelegramCloseGuardHost,
} from "./close-guard";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

function host(versionOk: boolean): TelegramCloseGuardHost & {
  disabled: number;
  enabled: number;
} {
  const state = { disabled: 0, enabled: 0 };
  return {
    ...state,
    isVersionAtLeast: () => versionOk,
    disableVerticalSwipes: () => {
      state.disabled += 1;
    },
    enableVerticalSwipes: () => {
      state.enabled += 1;
    },
    get disabled() {
      return state.disabled;
    },
    get enabled() {
      return state.enabled;
    },
  };
}

const old = host(false);
applyTelegramCloseGuard(old);
assertEqual(old.disabled, 0, "old client keeps swipes");

const current = host(true);
const release = bindTelegramCloseGuard(current);
assertEqual(current.disabled, 1, "current client disables swipes");
release();
assertEqual(current.enabled, 1, "unbind restores swipes");

const stale: TelegramCloseGuardHost = {
  isVersionAtLeast: () => true,
  disableVerticalSwipes: () => {
    throw new Error("stale");
  },
  enableVerticalSwipes: () => {
    throw new Error("stale");
  },
};
applyTelegramCloseGuard(stale);
bindTelegramCloseGuard(stale)();

const bare: TelegramCloseGuardHost = {};
applyTelegramCloseGuard(bare);
