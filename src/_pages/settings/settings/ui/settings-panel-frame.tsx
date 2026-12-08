"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/shared/lib/core";
import type { SettingsPanel } from "./use-settings-panel-history";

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
  const panelAnimClass =
    panel !== prevPanelRef.current
      ? panel != null
        ? "animate-panel-in"
        : "animate-panel-back"
      : undefined;

  useEffect(() => {
    prevPanelRef.current = panel;
  }, [panel]);

  return (
    <div
      key={panel ?? "root"}
      className={cn(
        "screen-pad-x flex flex-col gap-5 pb-4",
        panelAnimClass,
        className,
      )}
    >
      {children}
    </div>
  );
}
