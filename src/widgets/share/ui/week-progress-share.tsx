"use client";

import { useEffect, useRef, useState } from "react";
import {
  prepareWeekShare,
  SHARE_STORY_LABEL,
  SHARE_STORY_UNAVAILABLE,
  shareUnavailableMessage,
  shareWeekToChat,
  shareWeekToStory,
  WEEK_PROGRESS_CHAT_LABEL,
  WEEK_PROGRESS_HINT,
  WEEK_PROGRESS_TITLE,
  type WeekSharePayload,
} from "@/entities/share";
import { ApiError } from "@/shared/api";
import { cn } from "@/shared/lib/core";
import {
  haptic,
  isShareToStoryAvailable,
  loadTelegramWebApp,
} from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";
import { useConfirm } from "@/shared/ui/confirm-provider";

export function WeekProgressShare({
  tone = "solid",
  motion = true,
}: {
  tone?: "solid" | "card";
  /** Rise animation shifts layout paint; disable at the bottom of a long scroll. */
  motion?: boolean;
}) {
  const confirm = useConfirm();
  const [busy, setBusy] = useState<"chat" | "story" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [storyOk, setStoryOk] = useState(false);
  const cache = useRef<WeekSharePayload | null>(null);

  useEffect(() => {
    void loadTelegramWebApp().then((webApp) => {
      setStoryOk(isShareToStoryAvailable(webApp));
    });
  }, []);

  async function loadPayload(): Promise<WeekSharePayload | null> {
    if (cache.current) {
      return cache.current;
    }
    const payload = await prepareWeekShare();
    if (payload) {
      cache.current = payload;
    }
    return payload;
  }

  async function confirmSend(): Promise<boolean> {
    return confirm({
      message:
        "Картинка недели. Не попадёт: талия и максимум на раз. Вес и рабочие кг остаются на картинке, если они уже в дневнике.",
      confirmLabel: "Отправить",
      cancelLabel: "Не сейчас",
    });
  }

  async function shareChat() {
    const ok = await confirmSend();
    if (!ok) {
      return;
    }
    setBusy("chat");
    setError(null);
    haptic("commit");
    try {
      const payload = await loadPayload();
      if (!payload) {
        setError(shareUnavailableMessage());
        return;
      }
      const result = await shareWeekToChat(payload);
      if (result === "failed") {
        setError(shareUnavailableMessage());
      }
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : shareUnavailableMessage(),
      );
    } finally {
      setBusy(null);
    }
  }

  async function shareStory() {
    const ok = await confirmSend();
    if (!ok) {
      return;
    }
    setBusy("story");
    setError(null);
    haptic("commit");
    try {
      const payload = await loadPayload();
      if (!payload) {
        setError(shareUnavailableMessage());
        return;
      }
      const result = await shareWeekToStory(payload);
      if (result === "unavailable") {
        setError(SHARE_STORY_UNAVAILABLE);
      }
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : shareUnavailableMessage(),
      );
    } finally {
      setBusy(null);
    }
  }

  const working = busy != null;

  return (
    <div className="flex flex-col gap-3">
      <div
        className={cn(
          "flex flex-col gap-3.5 px-4 py-4",
          motion && "animate-rise",
          tone === "solid"
            ? "rounded-[var(--radius-2xl)] bg-primary text-primary-foreground shadow-[inset_0_1px_0_oklch(1_0_0/22%),0_10px_26px_-8px_color-mix(in_oklch,var(--primary)_50%,transparent)]"
            : "card-surface",
        )}
      >
        <div className="flex flex-col gap-0.5">
          <span className="text-lg font-semibold tracking-tight">
            {WEEK_PROGRESS_TITLE}
          </span>
          <span
            className={cn(
              "text-sm leading-snug",
              tone === "solid"
                ? "text-primary-foreground/82"
                : "text-muted-foreground",
            )}
          >
            {working ? "Собираю картинку…" : WEEK_PROGRESS_HINT}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant={tone === "solid" ? "secondary" : "default"}
            className="h-11 text-[0.9375rem]"
            disabled={working}
            aria-busy={busy === "chat"}
            onClick={() => void shareChat()}
          >
            {WEEK_PROGRESS_CHAT_LABEL}
          </Button>
          <Button
            type="button"
            variant={tone === "solid" ? "secondary" : "outline"}
            className="h-11 text-[0.9375rem]"
            disabled={working || !storyOk}
            aria-busy={busy === "story"}
            onClick={() => void shareStory()}
          >
            {SHARE_STORY_LABEL}
          </Button>
        </div>
      </div>

      {error ? (
        <p className="text-base leading-snug text-destructive">{error}</p>
      ) : null}
    </div>
  );
}
