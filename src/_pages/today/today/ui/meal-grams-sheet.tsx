"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  buildQuickGramButtons,
  formatYieldGrams,
  GramsStepperInput,
  layoutPortionGramSlots,
  parseGramsInput,
} from "@/entities/food";
import type { MealItem, MealType } from "@/entities/nutrition";
import {
  calcMacrosFromPer100,
  formatKcal,
  formatMacro,
} from "@/entities/nutrition";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";
import { SheetFrame } from "@/shared/ui/sheet-frame";
import {
  GramChips,
  PortionHistoryChips,
  saveMealItemGrams,
  usePortionCueData,
} from "@/widgets/day";
import { MealMoveButtons } from "./meal-move-buttons";
import { moveOpenMealItem } from "./move-open-meal-item";

export function MealGramsSheet({
  item,
  date,
  itemHref,
  meals = [],
  onClose,
}: {
  item: MealItem;
  date: string;
  itemHref: string;
  meals?: ReadonlyArray<{ id: string; meal_type: MealType }>;
  onClose: () => void;
}) {
  const cues = usePortionCueData(item.food_id);
  const [gramsInput, setGramsInput] = useState(formatYieldGrams(item.grams));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const grams = parseGramsInput(gramsInput);
  const totals = useMemo(() => {
    if (grams == null) {
      return null;
    }
    return calcMacrosFromPer100(item.per_100_snapshot, grams);
  }, [grams, item.per_100_snapshot]);

  async function saveGrams(value: number) {
    if (saving) {
      return;
    }
    if (value === item.grams) {
      onClose();
      return;
    }
    setGramsInput(formatYieldGrams(value));
    setSaving(true);
    setError(null);
    try {
      await saveMealItemGrams({ date, item, grams: value });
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
    if (grams === item.grams) {
      onClose();
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await saveMealItemGrams({ date, item, grams });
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
    const base = grams && grams > 0 ? grams : item.grams;
    const next = Math.max(1, Math.round(base * factor));
    haptic("tick");
    setGramsInput(formatYieldGrams(next));
    setError(null);
  }

  function applyDelta(delta: number) {
    const base = grams ?? item.grams;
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
        defaultPortionG: item.default_portion_g ?? null,
      })
    : null;

  return (
    <SheetFrame
      title={item.name_snapshot}
      headerAction={
        <Link
          href={itemHref}
          className="inline-flex h-7 items-center rounded-lg bg-muted/65 px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onClick={onClose}
        >
          Порция и ужарка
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
              className="font-num flex h-8 items-center justify-center rounded-xl bg-muted/65 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95"
              onClick={() => applyScale(0.5)}
            >
              ×0.5
            </button>
            <button
              type="button"
              className="font-num flex h-8 items-center justify-center rounded-xl bg-muted/65 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95"
              onClick={() => applyDelta(-25)}
            >
              −25 г
            </button>
            <button
              type="button"
              className="font-num flex h-8 items-center justify-center rounded-xl bg-muted/65 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95"
              onClick={() => applyDelta(25)}
            >
              +25 г
            </button>
            <button
              type="button"
              className="font-num flex h-8 items-center justify-center rounded-xl bg-muted/65 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95"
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
          {item.food_id ? (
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
            defaultPortionG={item.default_portion_g ?? null}
            defaultPortionLabel={item.default_portion_label ?? null}
            prepared={{ slots: layout.slots, usual: layout.usual }}
          />
          {error ? (
            <p className="text-xs leading-snug text-destructive">{error}</p>
          ) : null}
          <div data-keyboard-hide>
            <MealMoveButtons
              meals={meals}
              currentMealId={item.meal_id}
              itemId={item.id}
              disabled={saving}
              onMove={(mealId) => {
                void moveOpenMealItem({
                  date,
                  item,
                  mealId,
                  setSaving,
                  setError,
                  onClose,
                });
              }}
            />
          </div>
        </>
      )}
    </SheetFrame>
  );
}
