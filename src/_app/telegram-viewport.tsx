"use client";

import { useEffect } from "react";

import { bindFieldReveal } from "@/shared/lib/form";
import {
  bindTelegramViewport,
  loadTelegramWebApp,
  type TelegramViewportSource,
} from "@/shared/lib/telegram";

export function TelegramViewport() {
  useEffect(() => {
    let cancelled = false;
    let unbind: (() => void) | undefined;
    const releaseFields = bindFieldReveal();

    void loadTelegramWebApp().then((webApp) => {
      if (cancelled) {
        return;
      }
      unbind = bindTelegramViewport(webApp as TelegramViewportSource);
    });

    return () => {
      cancelled = true;
      unbind?.();
      releaseFields();
    };
  }, []);

  return null;
}
