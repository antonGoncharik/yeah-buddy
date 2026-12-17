"use client";

import Link from "next/link";
import { type ReactNode, useMemo, useState } from "react";
import {
  buildQuickGramButtons,
  formatYieldGrams,
  GramsStepperInput,
  layoutPortionGramSlots,
  parseGramsInput,
} from "@/entities/food";
import {
  calcMacrosFromPer100,
  formatKcal,
  formatMacro,
} from "@/entities/nutrition";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";
import { SheetFrame } from "@/shared/ui/sheet-frame";
import { GramChips } from "./gram-chips";
import { PortionHistoryChips } from "./portion-history-chips";
import { usePortionCueData } from "./use-portion-cues";

const SCALE_CLASS =
  "font-num flex h-8 items-center justify-center rounded-xl bg-muted/65 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95";

export function PortionGramsSheet({
  title,
  portionHref,
  portionLabel,
  initialGrams,
  per100,
  foodId,
  defaultPortionG,
  defaultPortionLabel,
  onPersist,
  onClose,
  after,
}: {
  title: string;
  portionHref: string;
  portionLabel: string;
  initialGrams: number;
  per100: {
    protein: number;
    fat: number;
    carbs: number;
    kcal: number;
  };
  foodId?: string | null;
  defaultPortionG: number | null;
  defaultPortionLabel: string | null;
  onPersist: (grams: number) => Promise<void>;
  onClose: () => void;
  after?: (input: {
    saving: boolean;
    setSaving: (saving: boolean) => void;
    setError: (error: string | null) => void;
  }) => ReactNode;
}) {
  const cues = usePortionCueData(foodId);
  const [gramsInput, setGramsInput] = useState(formatYieldGrams(initialGrams));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const grams = parseGramsInput(gramsInput);
  const totals = useMemo(() => {
    if (grams == null) {
      return null;
    }
    return calcMacrosFromPer100(per100, grams);
  }, [grams, per100]);

  async function saveGrams(value: number) {
    if (saving) {
      return;
    }
    if (value === initialGrams) {
      onClose();
      return;
    }
    setGramsInput(formatYieldGrams(value));
    setSaving(true);
    setError(null);
    try {
      await onPersist(value);
      haptic("commit");
      onClose();
    } catch (caught) {
      haptic("error");
      setSaving(false);
      setError(caught instanceof Error ? caught.message : "Не сохранилось.");
    }
  }

  async function onSave() {
    if (grams == null || saving) {
      haptic("warn");
      setError("Напиши граммы.");
      return;
    }
    if (grams === initialGrams) {
      onClose();
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onPersist(grams);
      haptic("commit");
      onClose();
    } catch (caught) {
      haptic("error");
      setSaving(false);
      setError(caught instanceof Error ? caught.message : "Не сохранилось.");
    }
  }

  const macroSplit = useMemo(() => {
    if (!totals) {
      return { p: 0, f: 0, c: 0 };
    }
    const pCal = Math.max(0, totals.protein * 4);
    const fCal = Math.max(0, totals.fat * 9);
    const cCal = Math.max(0, totals.carbs * 4);
    const sum = pCal + fCal + cCal;
    if (sum <= 0) {
      return { p: 0, f: 0, c: 0 };
    }
    return {
      p: Math.round((pCal / sum) * 100),
      f: Math.round((fCal / sum) * 100),
      c: Math.max(
        0,
        100 - Math.round((pCal / sum) * 100) - Math.round((fCal / sum) * 100),
      ),
    };
  }, [totals]);

  function applyScale(factor: number) {
    const base = grams && grams > 0 ? grams : initialGrams;
    const next = Math.max(1, Math.round(base * factor));
    haptic("tick");
    setGramsInput(formatYieldGrams(next));
    setError(null);
  }

  function applyDelta(delta: number) {
    const base = grams ?? initialGrams;
    const next = Math.max(5, Math.round(base + delta));
    haptic("tick");
    setGramsInput(formatYieldGrams(next));
    setError(null);
  }

  const layout = cues.ready
    ? layoutPortionGramSlots({
        options: buildQuickGramButtons({
          foodGrams: cues.foodGrams,
          userGrams: cues.userGrams,
        }),
        history: cues.history,
        defaultPortionG,
      })
    : null;

  return (
    <SheetFrame
      title={title}
      headerAction={
        <Link
          href={portionHref}
          className="inline-flex h-7 items-center rounded-lg bg-muted/65 px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onClick={onClose}
        >
          {portionLabel}
        </Link>
      }
      onCancel={onClose}
      footer={
        <Button
          type="button"
          className="h-11 w-full text-base"
          disabled={saving}
          onClick={() => void onSave()}
        >
          {saving ? "Сохраняю…" : "Записать"}
        </Button>
      }
    >
      {layout == null ? (
        <p className="text-sm text-muted-foreground">Собираю порцию…</p>
      ) : (
        <>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void onSave();
            }}
          >
            <GramsStepperInput
              size="sm"
              inputClassName="text-xl font-bold"
              value={gramsInput}
              onChange={(value) => {
                setGramsInput(value);
                setError(null);
              }}
              aria-invalid={error ? true : undefined}
            />
          </form>

          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              className={SCALE_CLASS}
              onClick={() => applyScale(0.5)}
            >
              ×0.5
            </button>
            <button
              type="button"
              className={SCALE_CLASS}
              onClick={() => applyDelta(-25)}
            >
              −25 г
            </button>
            <button
              type="button"
              className={SCALE_CLASS}
              onClick={() => applyDelta(25)}
            >
              +25 г
            </button>
            <button
              type="button"
              className={SCALE_CLASS}
              onClick={() => applyScale(1.5)}
            >
              ×1.5
            </button>
          </div>

          <div className="surface-inset flex flex-col gap-1 px-3 py-1.5">
            {totals ? (
              <>
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-num text-sm font-bold">
                    {formatKcal(totals.kcal)}{" "}
                    <span className="font-sans text-xs font-medium text-muted-foreground">
                      ккал
                    </span>
                  </p>
                  <p className="font-num text-xs font-medium text-muted-foreground">
                    <span className="text-foreground">
                      Б {formatMacro(totals.protein)}
                    </span>{" "}
                    · Ж {formatMacro(totals.fat)} · У{" "}
                    {formatMacro(totals.carbs)}
                  </p>
                </div>
                {macroSplit.p + macroSplit.f + macroSplit.c > 0 ? (
                  <div
                    aria-hidden
                    className="flex h-1 w-full gap-0.5 overflow-hidden rounded-full bg-foreground/8"
                  >
                    {macroSplit.p > 0 ? (
                      <span
                        className="h-full rounded-full bg-[var(--macro-protein)] transition-[width] duration-200"
                        style={{ width: `${macroSplit.p}%` }}
                      />
                    ) : null}
                    {macroSplit.f > 0 ? (
                      <span
                        className="h-full rounded-full bg-[var(--macro-fat)] transition-[width] duration-200"
                        style={{ width: `${macroSplit.f}%` }}
                      />
                    ) : null}
                    {macroSplit.c > 0 ? (
                      <span
                        className="h-full rounded-full bg-[var(--macro-carbs)] transition-[width] duration-200"
                        style={{ width: `${macroSplit.c}%` }}
                      />
                    ) : null}
                  </div>
                ) : null}
              </>
            ) : (
              <p className="text-xs text-muted-foreground">Напиши граммы</p>
            )}
          </div>
          {foodId ? (
            <PortionHistoryChips
              compact
              chips={layout.history}
              onPick={(value) => void saveGrams(value)}
            />
          ) : null}
          <GramChips
            compact
            currentGrams={grams}
            onPick={(value) => void saveGrams(value)}
            defaultPortionG={defaultPortionG}
            defaultPortionLabel={defaultPortionLabel}
            prepared={{ slots: layout.slots, usual: layout.usual }}
          />
          {error ? (
            <p className="text-xs leading-snug text-destructive">{error}</p>
          ) : null}
          {after?.({ saving, setSaving, setError })}
        </>
      )}
    </SheetFrame>
  );
}
