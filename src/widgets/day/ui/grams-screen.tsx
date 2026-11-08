"use client";

import type { FoodYield } from "@/entities/food";
import { GramsStepperInput } from "@/entities/food";
import type { FoodState } from "@/entities/nutrition";
import { formatKcal, formatMacro } from "@/entities/nutrition";
import { Button } from "@/shared/ui/button";
import { StickyActions } from "@/shared/ui/sticky-actions";
import { GramChips } from "./gram-chips";
import { GramsYieldToggle } from "./grams-yield-toggle";
import { PortionHistoryChips } from "./portion-history-chips";
import { useGramsScreen } from "./use-grams-screen";

export {
  addLumpMealItem,
  addMealItemGrams,
  addTemplateItemGrams,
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

  return (
    <form
      className="animate-rise flex flex-col gap-5 px-4 pb-[var(--app-field-scroll-pad)]"
      onSubmit={(event) => {
        event.preventDefault();
        if (!readOnly) {
          void grams.onSave();
        }
      }}
    >
      <div>
        <p className="text-2xl font-semibold tracking-tight">{name}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          На 100 г: Б {formatMacro(protein)} · Ж {formatMacro(fat)} · У{" "}
          {formatMacro(carbs)} · {formatKcal(kcal)} ккал
        </p>
      </div>

      {foodId && !readOnly ? (
        <PortionHistoryChips
          foodId={foodId}
          onPick={(value) => void grams.saveGrams(value)}
        />
      ) : null}

      <div className="flex items-center gap-2">
        {readOnly ? (
          <p className="min-w-0 flex-1 text-center text-3xl font-semibold tabular-nums">
            {grams.gramsInput}
            <span className="ml-1 text-lg font-medium text-muted-foreground">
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
        <div className="card-surface flex flex-col gap-1 px-5 py-4">
          <p className="text-3xl font-semibold tracking-tight tabular-nums">
            {formatKcal(grams.totals.kcal)}
            <span className="ml-1.5 text-base font-medium text-muted-foreground">
              ккал
            </span>
          </p>
          <p className="text-sm text-muted-foreground tabular-nums">
            Б {formatMacro(grams.totals.protein)} · Ж{" "}
            {formatMacro(grams.totals.fat)} · У{" "}
            {formatMacro(grams.totals.carbs)}
          </p>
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
          onPick={(value) => void grams.saveGrams(value)}
          defaultPortionG={grams.chip.grams ?? null}
          defaultPortionLabel={grams.chip.label ?? null}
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
