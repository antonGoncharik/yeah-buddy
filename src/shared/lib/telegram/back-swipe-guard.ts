import { overlayIdFromState } from "@/shared/lib/navigation/overlay-history";
import {
  readSettingsPanelHistory,
  writeSettingsPanelHistory,
} from "@/shared/lib/navigation/settings-panel-history";

export const TAB_ROOT_PATHS = ["/today", "/workouts", "/settings"] as const;

export type TabRootPath = (typeof TAB_ROOT_PATHS)[number];

export function isExactTabRoot(pathname: string): pathname is TabRootPath {
  return (TAB_ROOT_PATHS as readonly string[]).includes(pathname);
}

export type BackSwipeGuardState = {
  exitArmed: boolean;
};

export type BackPopDecision = "pass" | "arm" | "reset";

export function decideBackPop(
  state: BackSwipeGuardState,
  fromPath: string,
  toPath: string,
): { decision: BackPopDecision; next: BackSwipeGuardState } {
  if (!isExactTabRoot(toPath) || !isExactTabRoot(fromPath)) {
    return { decision: "reset", next: { exitArmed: false } };
  }
  if (state.exitArmed) {
    return { decision: "pass", next: { exitArmed: false } };
  }
  return { decision: "arm", next: { exitArmed: true } };
}

export const EXIT_ARM_MS = 3_000;

export function bindTelegramBackSwipeGuard(
  onArm: () => void,
  getPath: () => string,
): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  let state: BackSwipeGuardState = { exitArmed: false };
  let armTimer = 0;
  let pathRef = getPath();
  let leftState: unknown = window.history.state;

  const disarm = () => {
    state = { exitArmed: false };
    window.clearTimeout(armTimer);
    armTimer = 0;
  };

  const remember = () => {
    leftState = window.history.state;
  };
  const nativePush = window.history.pushState;
  const nativeReplace = window.history.replaceState;
  const wrappedPush: History["pushState"] = (data, unused, url) => {
    nativePush.call(window.history, data, unused, url);
    remember();
  };
  const wrappedReplace: History["replaceState"] = (data, unused, url) => {
    nativeReplace.call(window.history, data, unused, url);
    remember();
  };
  window.history.pushState = wrappedPush;
  window.history.replaceState = wrappedReplace;

  const ensureAnchor = () => {
    const path = getPath();
    if (!isExactTabRoot(path)) {
      return;
    }
    const current = window.history.state as Record<string, unknown> | null;
    if (current?.ybExitAnchor) {
      return;
    }
    try {
      window.history.pushState({ ...current, ybExitAnchor: true }, "");
    } catch {
      // ignore
    }
  };

  const onPop = () => {
    const fromPath = pathRef;
    const toPath = getPath();
    pathRef = toPath;

    const left = leftState;
    leftState = window.history.state;
    if (overlayIdFromState(left) != null) {
      disarm();
      return;
    }
    if (readSettingsPanelHistory(left) != null) {
      disarm();
      // The panel entry sits above the tab anchor. Put the anchor back if this
      // pop landed on the webview start, or Telegram finishes the activity
      // and the swipe opens the chat.
      if (isExactTabRoot(toPath)) {
        const landed = window.history.state as Record<string, unknown> | null;
        if (landed == null || landed.ybExitAnchor !== true) {
          try {
            const anchor = writeSettingsPanelHistory(landed, null);
            window.history.pushState({ ...anchor, ybExitAnchor: true }, "");
          } catch {
            // ignore
          }
        }
      }
      return;
    }

    const { decision, next } = decideBackPop(state, fromPath, toPath);
    state = next;

    if (decision === "reset") {
      disarm();
      return;
    }
    if (decision === "pass") {
      window.clearTimeout(armTimer);
      armTimer = 0;
      return;
    }

    try {
      window.history.pushState({ ybExitAnchor: true }, "");
    } catch {
      disarm();
      return;
    }
    onArm();
    window.clearTimeout(armTimer);
    armTimer = window.setTimeout(disarm, EXIT_ARM_MS);
  };

  ensureAnchor();
  window.addEventListener("popstate", onPop);

  return () => {
    window.removeEventListener("popstate", onPop);
    if (window.history.pushState === wrappedPush) {
      window.history.pushState = nativePush;
    }
    if (window.history.replaceState === wrappedReplace) {
      window.history.replaceState = nativeReplace;
    }
    disarm();
  };
}
