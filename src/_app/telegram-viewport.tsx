"use client";

import { useEffect } from "react";

import { bindFieldReveal } from "@/shared/lib/form";
import {
  bindTelegramViewport,
  loadTelegramWebApp,
  type TelegramViewportSource,
} from "@/shared/lib/telegram";

const FALLBACK_VIEWPORT_SOURCE: TelegramViewportSource = {
  onEvent() {},
  offEvent() {},
};

export function TelegramViewport() {
  useEffect(() => {
    let cancelled = false;
    let unbind = bindTelegramViewport(FALLBACK_VIEWPORT_SOURCE);
    const releaseFields = bindFieldReveal();

    void loadTelegramWebApp()
      .then((webApp) => {
        if (cancelled) {
          return;
        }
        unbind();
        unbind = bindTelegramViewport(webApp as TelegramViewportSource);
      })
      .catch(() => {
        // Fallback viewport listener remains active outside Telegram.
      });

    return () => {
      cancelled = true;
      unbind();
      releaseFields();
    };
  }, []);

  return null;
}
