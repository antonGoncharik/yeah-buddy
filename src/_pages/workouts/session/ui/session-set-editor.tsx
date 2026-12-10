"use client";

import { Mic } from "lucide-react";
import { type RefObject, useEffect, useRef, useState } from "react";
import type { WorkoutSet } from "@/entities/workout";
import {
  draftFromPlan,
  draftMatchesPlan,
  formatSetLine,
  loggedSetPatch,
  parseDecimal,
  plateDeltaLine,
  platesLine,
  platesPerSide,
  type SetDraft,
  setCountWord,
  setUsesSeconds,
  stepDraftValue,
} from "@/entities/workout";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";
import { SmoothCollapse } from "@/shared/ui/smooth-collapse";
import { BarSleevePreview } from "./bar-sleeve-preview";
import { SessionHoldTimer } from "./session-hold-timer";
import { SessionSetReservePicker } from "./session-set-reserve-picker";
import { SessionSetStepper } from "./session-set-stepper";
import { SessionSetVoice } from "./session-set-voice";
import { SessionWeightRuler } from "./session-weight-ruler";
import { weightDraftFromRuler } from "./weight-ruler";

export { setCountWord } from "@/entities/workout";

const HOLD_STEP_SECONDS = 5;

/** The sticky rest banner stays above the keyboard and off the open fields. */
function useClearOfStickyFooter(nodeRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const node = nodeRef.current;
    if (!node) {
      return;
    }
    let frame = 0;
    const place = () => {
      const footer = document.querySelector<HTMLElement>(".app-sticky-actions");
      if (!footer) {
        return;
      }
      const style = getComputedStyle(footer);
      if (style.display === "none" || style.visibility === "hidden") {
        return;
      }
      const editor = node.getBoundingClientRect();
      const bar = footer.getBoundingClientRect();
      if (bar.height < 1) {
        return;
      }
      const overlap = editor.bottom + 8 - bar.top;
      if (overlap <= 1) {
        return;
      }
      window.scrollBy(0, overlap);
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(place);
    };
    schedule();
    node.addEventListener("focusin", schedule);
    window.addEventListener("resize", schedule);
    const observer = new ResizeObserver(schedule);
    const footer = document.querySelector(".app-sticky-actions");
    if (footer) {
      observer.observe(footer);
    }
    const keyboard = new MutationObserver(schedule);
    keyboard.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-keyboard"],
    });
    return () => {
      cancelAnimationFrame(frame);
      node.removeEventListener("focusin", schedule);
      window.removeEventListener("resize", schedule);
      observer.disconnect();
      keyboard.disconnect();
    };
  }, [nodeRef]);
}

export function SessionSetEditor({
  set,
  draft,
  disabled,
  groupCount,
  weightStep,
  onDraft,
  onLog,
  previousKg = null,
}: {
  set: WorkoutSet;
  draft: SetDraft;
  disabled: boolean;
  groupCount: number;
  weightStep: number;
  onDraft: (patch: Partial<SetDraft>) => void;
  onLog?: (draft: SetDraft) => void;
  previousKg?: number | null;
}) {
  const withRir = set.set_type === "work";
  const timed = setUsesSeconds(set);
  const groupTitle =
    groupCount > 1 ? `${groupCount} ${setCountWord(groupCount)}` : null;
  const planLine = formatSetLine(set);
  const offPlan = !draftMatchesPlan(set, draft);
  const canLog = loggedSetPatch(set, draft) != null;
  const loadKg = parseDecimal(draft.weight) ?? 0;
  const sidePlates = platesPerSide(loadKg);
  const loadLine = platesLine(loadKg);
  const deltaLine = plateDeltaLine(previousKg, loadKg);
  const [voiceOpen, setVoiceOpen] = useState(false);

  function step(kind: "weight" | "reps" | "seconds", direction: -1 | 1) {
    haptic("tick");
    if (kind === "weight") {
      onDraft({
        weight: stepDraftValue(draft.weight, direction, weightStep, "weight"),
      });
      return;
    }
    if (kind === "seconds") {
      onDraft({
        seconds: stepDraftValue(
          draft.seconds,
          direction,
          HOLD_STEP_SECONDS,
          "seconds",
        ),
      });
      return;
    }
    onDraft({
      reps: stepDraftValue(draft.reps, direction, 1, "reps"),
    });
  }

  const editorRef = useRef<HTMLDivElement>(null);
  useClearOfStickyFooter(editorRef);

  return (
    <div
      ref={editorRef}
      className="w-full pt-1 pb-1"
      data-set-editor
      data-field-group
    >
      <div className="surface-inset flex flex-col gap-3 px-3.5 py-3.5">
        {groupTitle ? (
          <p className="text-sm font-medium text-muted-foreground">
            {groupTitle}
          </p>
        ) : null}
        <div className="flex items-center gap-2">
          <p className="min-w-0 flex-1 text-sm text-muted-foreground">
            План:{" "}
            <span className="font-num font-semibold text-foreground">
              {planLine}
            </span>
          </p>
          {!disabled && offPlan ? (
            <button
              type="button"
              className="shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/10"
              onClick={() => {
                haptic("tap");
                onDraft(draftFromPlan(set));
              }}
            >
              По плану
            </button>
          ) : null}
          {!disabled ? (
            <button
              type="button"
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-xl border shadow-2xs transition-colors",
                voiceOpen
                  ? "border-primary/30 bg-primary/12 text-primary"
                  : "border-border/70 bg-card text-muted-foreground hover:text-foreground",
              )}
              aria-label={voiceOpen ? "Скрыть ввод строкой" : "Сказать подход"}
              aria-expanded={voiceOpen}
              onClick={() => {
                haptic("tap");
                setVoiceOpen((open) => !open);
              }}
            >
              <Mic className="size-4" aria-hidden />
            </button>
          ) : null}
        </div>
        <SmoothCollapse open={voiceOpen}>
          <SessionSetVoice
            disabled={disabled}
            timed={timed}
            needsWeight={set.planned_weight != null && set.planned_weight > 0}
            draft={draft}
            onApply={onDraft}
            onCommit={
              onLog ? (patch) => onLog({ ...draft, ...patch }) : undefined
            }
          />
        </SmoothCollapse>
        <div className="flex flex-col gap-3">
          <SessionSetStepper
            label="Вес, кг"
            value={draft.weight}
            disabled={disabled}
            inputMode="decimal"
            enterKeyHint="next"
            onChange={(value) => onDraft({ weight: value })}
            onStep={(direction) => step("weight", direction)}
          />
          {disabled ? null : (
            <SessionWeightRuler
              kilograms={loadKg}
              onKilograms={(kg) =>
                onDraft({
                  weight: weightDraftFromRuler(draft.weight, kg, true),
                })
              }
            />
          )}
          {timed ? (
            <SessionSetStepper
              label="Секунды"
              value={draft.seconds}
              disabled={disabled}
              inputMode="decimal"
              enterKeyHint={withRir ? "next" : "done"}
              onChange={(value) => onDraft({ seconds: value })}
              onStep={(direction) => step("seconds", direction)}
            />
          ) : (
            <SessionSetStepper
              label="Повторы"
              value={draft.reps}
              disabled={disabled}
              inputMode="numeric"
              enterKeyHint={withRir ? "next" : "done"}
              onChange={(value) => onDraft({ reps: value })}
              onStep={(direction) => step("reps", direction)}
            />
          )}
        </div>
        {loadLine ? (
          <div className="flex items-center gap-2.5 rounded-xl bg-card/75 px-3 py-2 ring-1 ring-inset ring-border/45">
            {sidePlates && sidePlates.length > 0 ? (
              <BarSleevePreview plates={sidePlates} />
            ) : null}
            <p className="font-num min-w-0 flex-1 text-xs leading-snug text-muted-foreground">
              {loadLine}
              {deltaLine ? (
                <span className="text-foreground/80"> {deltaLine}</span>
              ) : null}
            </p>
          </div>
        ) : null}
        {timed ? (
          <SessionHoldTimer
            seconds={parseDecimal(draft.seconds)}
            disabled={disabled}
          />
        ) : null}
        {withRir ? (
          <SessionSetReservePicker
            set={set}
            draft={draft}
            disabled={disabled}
            onDraft={onDraft}
          />
        ) : null}
        {onLog && !disabled ? (
          <Button
            type="button"
            className="h-14 w-full text-lg font-semibold"
            disabled={!canLog}
            onClick={() => {
              haptic("commit");
              onLog(draft);
            }}
          >
            Сделал
          </Button>
        ) : null}
      </div>
    </div>
  );
}
