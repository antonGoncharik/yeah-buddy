"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  isSettingsPanelDismissSwipe,
  readSettingsPanelHistory,
  writeSettingsPanelHistory,
} from "@/shared/lib/navigation";

const SETTINGS_PANELS = [
  "goals",
  "food",
  "gym",
  "people",
  "look",
  "data",
] as const;

export type SettingsPanel = (typeof SETTINGS_PANELS)[number];

const SWIPE_LOCK_MS = 400;

function parsePanel(value: string | null): SettingsPanel | null {
  if (value != null && (SETTINGS_PANELS as readonly string[]).includes(value)) {
    return value as SettingsPanel;
  }
  return null;
}

function swipeIgnoredTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) {
    return false;
  }
  if (
    target.closest(
      "input, textarea, select, [contenteditable='true'], [data-swipe-ignore]",
    )
  ) {
    return true;
  }
  let node: Element | null = target.parentElement;
  while (node && node !== document.documentElement) {
    const overflow = getComputedStyle(node).overflowX;
    if (
      (overflow === "auto" || overflow === "scroll") &&
      node.scrollWidth > node.clientWidth + 1
    ) {
      return true;
    }
    node = node.parentElement;
  }
  return false;
}

export function useSettingsPanelHistory() {
  const [panel, setPanel] = useState<SettingsPanel | null>(null);
  const fromPopRef = useRef(false);
  const closeLockRef = useRef(false);
  const panelRef = useRef(panel);
  panelRef.current = panel;

  const closePanel = useCallback(() => {
    if (closeLockRef.current || panelRef.current == null) {
      return;
    }
    if (readSettingsPanelHistory(window.history.state) != null) {
      closeLockRef.current = true;
      window.setTimeout(() => {
        closeLockRef.current = false;
      }, SWIPE_LOCK_MS);
      window.history.back();
      return;
    }
    setPanel(null);
  }, []);

  useEffect(() => {
    const onPop = () => {
      const next = parsePanel(readSettingsPanelHistory(window.history.state));
      if (next === panelRef.current) {
        return;
      }
      fromPopRef.current = true;
      closeLockRef.current = true;
      window.setTimeout(() => {
        closeLockRef.current = false;
      }, SWIPE_LOCK_MS);
      setPanel(next);
    };
    window.addEventListener("popstate", onPop);
    const initial = parsePanel(readSettingsPanelHistory(window.history.state));
    if (initial != null) {
      fromPopRef.current = true;
      setPanel(initial);
    }
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useLayoutEffect(() => {
    if (fromPopRef.current) {
      fromPopRef.current = false;
      return;
    }
    const current = parsePanel(readSettingsPanelHistory(window.history.state));
    if (current === panel || panel == null) {
      return;
    }
    try {
      const next = writeSettingsPanelHistory(window.history.state, panel);
      if (current == null) {
        window.history.pushState(next, "");
      } else {
        window.history.replaceState(next, "");
      }
    } catch {
      // Locked webviews still close through the header button.
    }
  }, [panel]);

  useLayoutEffect(() => {
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    return () => {
      window.history.scrollRestoration = previous;
    };
  }, []);

  const skipScrollRef = useRef(true);
  useLayoutEffect(() => {
    if (skipScrollRef.current) {
      skipScrollRef.current = false;
      return;
    }
    const root = document.documentElement;
    if (panel !== undefined) {
      const previousBehavior = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollTo(0, 0);
      root.style.scrollBehavior = previousBehavior;
    }
  }, [panel]);

  useEffect(() => {
    if (panel == null) {
      return;
    }
    const root = document.documentElement;
    root.classList.add("settings-panel-open");

    let startX = 0;
    let startY = 0;
    let tracking = false;
    let claimed = false;

    const onStart = (event: TouchEvent) => {
      if (event.touches.length !== 1 || swipeIgnoredTarget(event.target)) {
        tracking = false;
        return;
      }
      const touch = event.touches[0];
      if (!touch) {
        tracking = false;
        return;
      }
      const edge = 28;
      if (touch.clientX <= edge || touch.clientX >= window.innerWidth - edge) {
        tracking = false;
        return;
      }
      startX = touch.clientX;
      startY = touch.clientY;
      tracking = true;
      claimed = false;
    };

    const onMove = (event: TouchEvent) => {
      if (!tracking || event.touches.length !== 1) {
        return;
      }
      const touch = event.touches[0];
      if (!touch) {
        return;
      }
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy)) {
        return;
      }
      claimed = true;
      if (event.cancelable) {
        event.preventDefault();
      }
    };

    const onEnd = (event: TouchEvent) => {
      if (!tracking) {
        return;
      }
      tracking = false;
      const touch = event.changedTouches[0];
      if (!touch || !claimed) {
        return;
      }
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      if (!isSettingsPanelDismissSwipe(dx, dy)) {
        return;
      }
      closePanel();
    };

    const onCancel = () => {
      tracking = false;
    };

    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: false });
    document.addEventListener("touchend", onEnd);
    document.addEventListener("touchcancel", onCancel);
    return () => {
      root.classList.remove("settings-panel-open");
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchmove", onMove);
      document.removeEventListener("touchend", onEnd);
      document.removeEventListener("touchcancel", onCancel);
    };
  }, [panel, closePanel]);

  const openPanel = useCallback((next: SettingsPanel) => {
    setPanel(next);
  }, []);

  return { panel, openPanel, closePanel };
}
