"use client";

import { useRef } from "react";
import { cn } from "@/shared/lib/core";
import { settingsPanelMotion } from "@/shared/lib/navigation";
import type { SettingsPanel } from "./use-settings-panel-history";

const SETTINGS_ROOT_SEEN = "yb-settings-root-seen";

function settingsRootReturn(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  try {
    const seen = window.sessionStorage.getItem(SETTINGS_ROOT_SEEN) === "1";
    window.sessionStorage.setItem(SETTINGS_ROOT_SEEN, "1");
    return seen;
  } catch {
    return false;
  }
}

export function SettingsPanelFrame({
  panel,
  className,
  children,
}: {
  panel: SettingsPanel | null;
  className?: string;
  children: React.ReactNode;
}) {
  const prevPanelRef = useRef<SettingsPanel | null>(panel);
  const motionRef = useRef<"enter" | "static">("enter");
  const routeReturnRef = useRef<boolean | null>(null);
  if (routeReturnRef.current == null) {
    routeReturnRef.current = settingsRootReturn();
  }
  if (prevPanelRef.current !== panel) {
    motionRef.current = settingsPanelMotion(prevPanelRef.current, panel);
    prevPanelRef.current = panel;
  } else if (routeReturnRef.current && panel == null) {
    motionRef.current = "static";
  }

  return (
    <div
      key={panel ?? "root"}
      data-panel-motion={motionRef.current === "static" ? "static" : undefined}
      className={cn(
        "screen-pad-x flex flex-col gap-5 pb-4",
        panel != null && motionRef.current === "enter" && "animate-panel-in",
        className,
      )}
    >
      {children}
    </div>
  );
}
