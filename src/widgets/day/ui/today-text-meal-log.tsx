"use client";

import { useEffect, useRef, useState } from "react";
import {
  normalizeMealLogText,
  plateRowsReadyToSave,
  textMealRemainingLine,
} from "@/entities/ai";

import { useDiaryDensity } from "@/entities/day";
import { MealChatHint } from "@/features/meal-chat";
import {
  AI_TEXT_MEAL_EMPTY,
  AI_TEXT_MEAL_INCOMPLETE,
  cn,
  LOAD_FAILED,
  MEAL_UNDO_ACTION,
  reportActionError,
} from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";
import { useUndoToast } from "@/shared/ui/undo-toast-provider";
import { mealAddedLine } from "./added-meal-label";
import { removeMealItem } from "./grams-save";
import { mealActionButtonClass } from "./meal-action-bar";
import { persistPlateRows } from "./persist-plate-rows";
import { requestTextMealDraft } from "./text-meal-draft";

export function TodayTextMealForm({
  date,
  mealId,
  busy,
  embedded = false,
  onDone,
}: {
  date: string;
  mealId: string;
  busy: boolean;
  embedded?: boolean;
  onDone?: () => void;
}) {
  const { density } = useDiaryDensity();
  const compact = density === "compact";
  const [text, setText] = useState("");
  const [working, setWorking] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const undo = useUndoToast();

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const quotaLine = textMealRemainingLine(remaining);
  const disabled = busy || working || remaining === 0;

  async function submit() {
    if (disabled) {
      return;
    }
    const normalized = normalizeMealLogText(text);
    if (!normalized) {
      setError(AI_TEXT_MEAL_EMPTY);
      haptic("warn");
      return;
    }

    setWorking(true);
    setError(null);
    try {
      const draft = await requestTextMealDraft(normalized);
      if (draft.remaining != null) {
        setRemaining(draft.remaining);
      }
      if (draft.items.length === 0) {
        setError(AI_TEXT_MEAL_EMPTY);
        haptic("warn");
        return;
      }
      if (!plateRowsReadyToSave(draft.items)) {
        setError(AI_TEXT_MEAL_INCOMPLETE);
        haptic("warn");
        return;
      }
      const saved = await persistPlateRows({
        date,
        mealId,
        rows: draft.items,
        logVia: "text",
      });
      if (!saved.ok) {
        setError(saved.message);
        haptic("warn");
        return;
      }
      haptic("commit");
      const ids = saved.itemIds;
      if (ids.length > 0) {
        const names = draft.items.map((item) => item.name);
        const grams = draft.items.length === 1 ? draft.items[0]?.grams : null;
        undo({
          message: mealAddedLine(names, grams),
          actionLabel: MEAL_UNDO_ACTION,
          onUndo: async () => {
            for (const itemId of ids) {
              await removeMealItem({ date, itemId });
            }
          },
        });
      }
      setText("");
      onDone?.();
    } catch (caught) {
      haptic("error");
      reportActionError(caught instanceof Error ? caught.message : LOAD_FAILED);
    } finally {
      setWorking(false);
    }
  }

  return (
    <div
      className={cn(
        "flex flex-col",
        embedded
          ? compact
            ? "gap-1.5"
            : "gap-2"
          : cn("card-surface px-4", compact ? "gap-1.5 py-2" : "gap-2 py-3"),
      )}
    >
      <textarea
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setError(null);
        }}
        placeholder="овсянка 80 г, яйца 2 шт"
        enterKeyHint="send"
        ref={inputRef}
        rows={1}
        disabled={disabled}
        className={cn(
          "field-control max-h-36 w-full resize-none rounded-2xl px-3.5 text-foreground",
          compact ? "text-sm" : "text-base",
        )}
        onKeyDown={(event) => {
          if (
            event.key === "Enter" &&
            !event.shiftKey &&
            !event.nativeEvent.isComposing
          ) {
            event.preventDefault();
            void submit();
          }
        }}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <MealChatHint className="text-xs" />
        {quotaLine ? (
          <span className="font-num rounded-full bg-muted/75 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
            {quotaLine}
          </span>
        ) : null}
      </div>
      {error ? (
        <p className="text-sm leading-snug text-destructive">{error}</p>
      ) : null}
      <Button
        type="button"
        className={cn("w-full", mealActionButtonClass)}
        disabled={disabled || text.trim() === ""}
        onClick={() => void submit()}
      >
        {working ? "Разбираю…" : "Записать"}
      </Button>
    </div>
  );
}
