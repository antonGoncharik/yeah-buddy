"use client";

import type { FoodYield } from "@/entities/food";
import {
  buildQuickGramButtons,
  GramsStepperInput,
  layoutPortionGramSlots,
} from "@/entities/food";
import type { FoodState } from "@/entities/nutrition";
import { formatKcal, formatMacro } from "@/entities/nutrition";
import { AnimatedNumber } from "@/shared/ui/animated-number";
import { Button } from "@/shared/ui/button";
import { StickyActions } from "@/shared/ui/sticky-actions";
import { GramChips } from "./gram-chips";
import { GramsYieldToggle } from "./grams-yield-toggle";
import { PortionHistoryChips } from "./portion-history-chips";
import { useGramsScreen } from "./use-grams-screen";
import { usePortionCueData } from "./use-portion-cues";

export {
  addLumpMealItem,
  addMealItemGrams,
  addTemplateItemGrams,
  removeMealItem,
  saveLumpMealItem,
  saveMealItemGrams,
  saveTemplateItemGrams,
} from "./grams-save";

export function GramsScreen({
  name,
  protein,
  fat,
  carbs,
  kcal,
  initialGrams,
  defaultPortionG,
  defaultPortionLabel,
  yieldPair = null,
  foodState,
  allowCooked = false,
  foodId,
  save,
  backHref,
  doneHref,
  readOnly = false,
}: {
  name: string;
  protein: number;
  fat: number;
  carbs: number;
  kcal: number;
  initialGrams: number;
  defaultPortionG: number | null;
  defaultPortionLabel: string | null;
  yieldPair?: FoodYield | null;
  foodState?: FoodState;
  allowCooked?: boolean;
  foodId?: string;
  save?: (grams: number) => Promise<void>;
  backHref: string;
  doneHref: string;
  readOnly?: boolean;
}) {
  const cues = usePortionCueData(foodId, { enabled: !readOnly });
  const grams = useGramsScreen({
    protein,
    fat,
    carbs,
    kcal,
    initialGrams,
    defaultPortionG,
    defaultPortionLabel,
    yieldPair,
    foodState,
    allowCooked,
    save,
    backHref,
    doneHref,
    readOnly,
  });

  const macroSplit = (() => {
    if (!grams.totals) {
      return { p: 0, f: 0, c: 0 };
    }
    const pCal = Math.max(0, grams.totals.protein * 4);
    const fCal = Math.max(0, grams.totals.fat * 9);
    const cCal = Math.max(0, grams.totals.carbs * 4);
    const sum = pCal + fCal + cCal;
    if (sum <= 0) {
      return { p: 0, f: 0, c: 0 };
    }
    const p = Math.round((pCal / sum) * 100);
    const f = Math.round((fCal / sum) * 100);
    return { p, f, c: Math.max(0, 100 - p - f) };
  })();

  if (!readOnly && !cues.ready) {
    return (
      <p className="screen-pad-x py-8 text-sm text-muted-foreground">
        Собираю порцию…
      </p>
    );
  }

  const layout = layoutPortionGramSlots({
    options: buildQuickGramButtons({
      foodGrams: cues.foodGrams,
      userGrams: cues.userGrams,
    }),
    history: cues.history,
    defaultPortionG: grams.chip.grams ?? defaultPortionG,
  });

  return (
    <form
      className="screen-pad-x animate-rise flex flex-col gap-5 pb-[var(--app-field-scroll-pad)]"
      onSubmit={(event) => {
        event.preventDefault();
        if (!readOnly) {
          void grams.onSave();
        }
      }}
    >
      <div>
        <p className="text-2xl font-semibold tracking-tight">{name}</p>
        <p className="font-num mt-1 text-xs font-medium text-muted-foreground">
          На 100 г: Б {formatMacro(protein)} · Ж {formatMacro(fat)} · У{" "}
          {formatMacro(carbs)} · {formatKcal(kcal)} ккал
        </p>
      </div>

      {foodId && !readOnly ? (
        <PortionHistoryChips
          chips={layout.history}
          onPick={(value) => void grams.saveGrams(value)}
        />
      ) : null}

      <div className="flex items-center gap-2">
        {readOnly ? (
          <p className="font-num min-w-0 flex-1 text-center text-3xl font-bold">
            {grams.gramsInput}
            <span className="ml-1 font-sans text-lg font-medium text-muted-foreground">
              г
            </span>
          </p>
        ) : (
          <GramsStepperInput
            value={grams.gramsInput}
            onChange={grams.setGramsInput}
            aria-invalid={grams.error ? true : undefined}
          />
        )}
      </div>

      {grams.totals ? (
        <div className="card-surface flex flex-col gap-3 px-4 py-4">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-xs font-semibold tracking-[0.04em] text-muted-foreground uppercase">
              В порции
            </span>
            <p className="font-num text-3xl font-bold leading-none">
              <AnimatedNumber
                value={grams.totals.kcal}
                format={(n) => formatKcal(Math.round(n))}
              />
              <span className="ml-1.5 font-sans text-sm font-medium text-muted-foreground">
                ккал
              </span>
            </p>
          </div>
          {macroSplit.p + macroSplit.f + macroSplit.c > 0 ? (
            <div
              aria-hidden
              className="flex h-1.5 w-full gap-0.5 overflow-hidden rounded-full bg-foreground/8"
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
          <div className="grid grid-cols-3 gap-2">
            <div className="surface-inset px-2.5 py-2">
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="size-1.5 rounded-full bg-[var(--macro-protein)]" />
                Белок
              </span>
              <p className="font-num mt-0.5 text-sm font-bold">
                {formatMacro(grams.totals.protein)} г
              </p>
            </div>
            <div className="surface-inset px-2.5 py-2">
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="size-1.5 rounded-full bg-[var(--macro-fat)]" />
                Жир
              </span>
              <p className="font-num mt-0.5 text-sm font-bold">
                {formatMacro(grams.totals.fat)} г
              </p>
            </div>
            <div className="surface-inset px-2.5 py-2">
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="size-1.5 rounded-full bg-[var(--macro-carbs)]" />
                Углеводы
              </span>
              <p className="font-num mt-0.5 text-sm font-bold">
                {formatMacro(grams.totals.carbs)} г
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {grams.pair ? (
        <GramsYieldToggle
          mode={grams.gramsMode}
          nativeLabel={grams.nativeLabel}
          equivalentLabel={grams.equivalentLabel}
          disabled={readOnly}
          onChange={grams.changeMode}
        />
      ) : null}

      {readOnly ? null : (
        <GramChips
          currentGrams={grams.nativeGrams > 0 ? grams.nativeGrams : null}
          onPick={(value) => void grams.saveGrams(value)}
          defaultPortionG={grams.chip.grams ?? null}
          defaultPortionLabel={grams.chip.label ?? null}
          prepared={{ slots: layout.slots, usual: layout.usual }}
        />
      )}

      {grams.error ? (
        <p className="text-base leading-snug text-destructive">{grams.error}</p>
      ) : null}

      {readOnly ? null : (
        <StickyActions>
          <Button
            type="submit"
            className="h-14 text-lg"
            disabled={grams.saving}
          >
            Сохранить
          </Button>
        </StickyActions>
      )}
    </form>
  );
}
