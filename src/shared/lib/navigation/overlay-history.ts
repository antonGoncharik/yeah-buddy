export const OVERLAY_HISTORY_KEY = "ybOverlay";

const closers = new Map<number, () => void>();
let seq = 1;
let currentState: unknown = null;
let listening = false;

export function overlayIdFromState(state: unknown): number | null {
  if (typeof state !== "object" || state == null) {
    return null;
  }
  if (!(OVERLAY_HISTORY_KEY in state)) {
    return null;
  }
  const id = (state as Record<string, unknown>)[OVERLAY_HISTORY_KEY];
  return typeof id === "number" && Number.isFinite(id) ? id : null;
}

/** History entry first, then a keyboard that never got one. */
/** True when Back did not pop the overlay that asked to close. */
export function overlayBackMissed(input: {
  armedId: number | null;
  historyId: number | null;
}): boolean {
  return input.armedId != null && input.armedId === input.historyId;
}

export function overlayBackCloses(input: {
  historyOverlay: boolean;
  keyboard: boolean;
}): "overlay" | "keyboard" | null {
  if (input.historyOverlay) {
    return "overlay";
  }
  if (input.keyboard) {
    return "keyboard";
  }
  return null;
}

/**
 * A tap on Save or a gram chip blurs the field. Drop the keyboard entry in
 * place so that tap still runs, instead of eating it with history.back().
 */
export function keyboardBlurAction(movedToControl: boolean): "drop" | "back" {
  return movedToControl ? "drop" : "back";
}

function isTextField(node: EventTarget | null): boolean {
  if (!(node instanceof HTMLElement)) {
    return false;
  }
  if (node instanceof HTMLTextAreaElement) {
    return !node.disabled && !node.readOnly;
  }
  if (node instanceof HTMLInputElement) {
    const skip = new Set([
      "hidden",
      "button",
      "submit",
      "reset",
      "checkbox",
      "radio",
      "file",
      "range",
      "color",
    ]);
    return !node.disabled && !node.readOnly && !skip.has(node.type);
  }
  return node.isContentEditable;
}

export function keyboardIsOpen(): boolean {
  if (typeof document === "undefined") {
    return false;
  }
  return (
    document.documentElement.dataset.keyboard === "open" ||
    isTextField(document.activeElement)
  );
}

export function blurKeyboard(): void {
  if (typeof document === "undefined") {
    return;
  }
  const active = document.activeElement;
  if (active instanceof HTMLElement) {
    active.blur();
  }
}

export function pushOverlay(close: () => void): number {
  const id = seq;
  seq += 1;
  closers.set(id, close);
  const current = window.history.state;
  const base =
    typeof current === "object" && current != null
      ? { ...(current as Record<string, unknown>) }
      : {};
  window.history.pushState({ ...base, [OVERLAY_HISTORY_KEY]: id }, "");
  currentState = window.history.state;
  return id;
}

export function requestOverlayBack(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  const step = overlayBackCloses({
    historyOverlay: overlayIdFromState(window.history.state) != null,
    keyboard: keyboardIsOpen(),
  });
  if (step === "overlay") {
    window.history.back();
    return true;
  }
  if (step === "keyboard") {
    blurKeyboard();
    return true;
  }
  return false;
}

function notePop(): void {
  const previous = currentState;
  currentState = window.history.state;
  const id = overlayIdFromState(previous);
  if (id == null) {
    return;
  }
  const close = closers.get(id);
  closers.delete(id);
  close?.();
}

export function bindOverlayHistory(): () => void {
  if (typeof window === "undefined" || listening) {
    return () => {};
  }
  listening = true;
  currentState = window.history.state;
  let keyboardId: number | null = null;
  let keyboardUnder: number | null = null;

  const onPop = () => {
    const leftKeyboard = keyboardId;
    notePop();
    if (leftKeyboard != null && !closers.has(leftKeyboard)) {
      keyboardId = null;
    }
  };

  const onFocusIn = (event: FocusEvent) => {
    if (!isTextField(event.target)) {
      return;
    }
    if (
      keyboardId != null &&
      overlayIdFromState(window.history.state) === keyboardId
    ) {
      return;
    }
    keyboardUnder = overlayIdFromState(window.history.state);
    keyboardId = pushOverlay(() => {
      keyboardId = null;
      keyboardUnder = null;
      blurKeyboard();
    });
  };

  const dropKeyboardEntry = (id: number) => {
    closers.delete(id);
    keyboardId = null;
    const next = { ...(window.history.state as Record<string, unknown>) };
    if (keyboardUnder == null) {
      delete next[OVERLAY_HISTORY_KEY];
    } else {
      next[OVERLAY_HISTORY_KEY] = keyboardUnder;
    }
    keyboardUnder = null;
    window.history.replaceState(next, "");
    currentState = window.history.state;
  };

  const onFocusOut = () => {
    window.setTimeout(() => {
      if (isTextField(document.activeElement) || keyboardId == null) {
        return;
      }
      const id = keyboardId;
      if (overlayIdFromState(window.history.state) !== id) {
        keyboardId = null;
        keyboardUnder = null;
        closers.delete(id);
        return;
      }
      const active = document.activeElement;
      const movedToControl =
        active instanceof HTMLElement &&
        Boolean(active.closest("button, a, [role='button']"));
      if (keyboardBlurAction(movedToControl) === "drop") {
        dropKeyboardEntry(id);
        return;
      }
      keyboardId = null;
      keyboardUnder = null;
      window.history.back();
    }, 0);
  };

  window.addEventListener("popstate", onPop);
  document.addEventListener("focusin", onFocusIn);
  document.addEventListener("focusout", onFocusOut);

  return () => {
    listening = false;
    window.removeEventListener("popstate", onPop);
    document.removeEventListener("focusin", onFocusIn);
    document.removeEventListener("focusout", onFocusOut);
    keyboardId = null;
  };
}

export function releaseOverlay(id: number): void {
  closers.delete(id);
  if (typeof window === "undefined") {
    return;
  }
  if (overlayIdFromState(window.history.state) !== id) {
    return;
  }
  const next = { ...(window.history.state as Record<string, unknown>) };
  delete next[OVERLAY_HISTORY_KEY];
  window.history.replaceState(next, "");
  currentState = window.history.state;
}
