"use client";

import type { PlateDraftItem } from "@/entities/ai";
import {
  type FoodYield,
  formatYieldGrams,
  type GramsMode,
  gramsChipForMode,
  nativeYieldLabel,
  parseGramsInput,
  toNativeGrams,
  yieldEquivalentLabel,
} from "@/entities/food";
import {
  calcMacrosFromPer100,
  formatKcal,
  formatMacro,
} from "@/entities/nutrition";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { RemoveRowButton } from "@/shared/ui/remove-row-button";
import { GramChips } from "./gram-chips";
import { GramsYieldToggle } from "./grams-yield-toggle";
import { PlateDraftLumpFields } from "./plate-draft-new-fields";

export function PlateDraftRow({
  item,
  gramsInput,
  gramsMode,
  yieldPair,
  proteinInput,
  fatInput,
  carbsInput,
  onGramsChange,
  onGramsModeChange,
  onRemove,
  onChangeFood,
  onToLump,
  onPatchLump,
}: {
  item: PlateDraftItem;
  gramsInput: string;
  gramsMode: GramsMode;
  yieldPair: FoodYield | null;
  proteinInput: string;
  fatInput: string;
  carbsInput: string;
  onGramsChange: (value: string) => void;
  onGramsModeChange: (mode: GramsMode) => void;
  onRemove: () => void;
  onChangeFood: () => void;
  onToLump?: () => void;
  onPatchLump?: (patch: {
    name?: string;
    proteinInput?: string;
    fatInput?: string;
    carbsInput?: string;
  }) => void;
}) {
  const grams = parseGramsInput(gramsInput) ?? 0;
  const nativeGrams = toNativeGrams(grams, gramsMode, yieldPair);
  const totals =
    item.kind === "food" && nativeGrams > 0
      ? calcMacrosFromPer100(
          {
            protein: item.protein_per_100,
            fat: item.fat_per_100,
            carbs: item.carbs_per_100,
            kcal: item.kcal_per_100,
          },
          nativeGrams,
        )
      : item.kind === "lump"
        ? {
            protein: item.protein,
            fat: item.fat,
            carbs: item.carbs,
            kcal: item.kcal,
          }
        : null;
  const nativeLabel = nativeYieldLabel(
    item.kind === "food" ? item.state : "raw",
  );
  const chip = gramsChipForMode(
    gramsMode,
    yieldPair,
    item.kind === "food" ? item.default_portion_g : null,
    item.kind === "food" ? item.default_portion_label : null,
  );

  return (
    <div className="card-surface flex flex-col gap-3 px-4 py-4">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <span className="inline-flex rounded-md bg-muted/80 px-2 py-0.5 text-xs font-medium text-muted-foreground">
            {item.kind === "lump" ? "Быстрая запись" : "Из базы"}
          </span>
          {item.kind === "lump" && onPatchLump ? (
            <div className="mt-2 flex flex-col gap-2">
              <Label className="text-sm">Что это</Label>
              <Input
                value={item.name}
                placeholder="Картофель фри, шаурма…"
                onChange={(event) => onPatchLump({ name: event.target.value })}
                className="h-12 text-base"
              />
            </div>
          ) : (
            <p className="mt-1.5 text-lg font-semibold tracking-tight">
              {item.name}
            </p>
          )}
          {item.kind === "food" ? (
            <p className="font-num mt-0.5 text-xs text-muted-foreground">
              На 100 г: Б {formatMacro(item.protein_per_100)} · Ж{" "}
              {formatMacro(item.fat_per_100)} · У{" "}
              {formatMacro(item.carbs_per_100)}
            </p>
          ) : null}
        </div>
        <RemoveRowButton onClick={onRemove} />
      </div>

      {item.kind === "lump" && onPatchLump ? (
        <>
          <div className="flex flex-col gap-2">
            <Label className="text-base">Граммы</Label>
            <Input
              inputMode="decimal"
              enterKeyHint="done"
              value={gramsInput}
              onChange={(event) => onGramsChange(event.target.value)}
              className="h-12 text-lg"
            />
          </div>
          <GramChips
            currentGrams={grams > 0 ? grams : null}
            onPick={(value) => onGramsChange(formatYieldGrams(value))}
            defaultPortionG={null}
            defaultPortionLabel={null}
          />
          <PlateDraftLumpFields
            item={item}
            proteinInput={proteinInput}
            fatInput={fatInput}
            carbsInput={carbsInput}
            onPatchLump={onPatchLump}
          />
        </>
      ) : null}

      {item.kind === "food" ? (
        <>
          <div className="flex flex-col gap-2">
            <Label className="text-base">Граммы</Label>
            <Input
              inputMode="decimal"
              enterKeyHint="done"
              value={gramsInput}
              onChange={(event) => onGramsChange(event.target.value)}
              className="h-12 text-lg"
            />
          </div>

          {yieldPair ? (
            <GramsYieldToggle
              mode={gramsMode}
              nativeLabel={nativeLabel}
              equivalentLabel={yieldEquivalentLabel(
                nativeGrams,
                gramsMode,
                yieldPair,
                nativeLabel,
              )}
              onChange={onGramsModeChange}
            />
          ) : null}

          <GramChips
            foodId={item.foodId}
            currentGrams={grams > 0 ? grams : null}
            onPick={(value) => onGramsChange(formatYieldGrams(value))}
            defaultPortionG={chip.grams ?? null}
            defaultPortionLabel={chip.label ?? null}
          />
        </>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-xl text-xs font-medium"
          onClick={onChangeFood}
        >
          {item.kind === "lump" ? "Это из базы" : "Другой продукт"}
        </Button>
        {item.kind === "food" && onToLump ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="rounded-xl text-xs font-medium text-muted-foreground"
            onClick={onToLump}
          >
            Не из базы
          </Button>
        ) : null}
      </div>

      {item.kind === "food" && totals ? (
        <div className="surface-inset flex items-baseline justify-between gap-2 px-3 py-2">
          <span className="font-num text-xs font-medium text-muted-foreground">
            Б {formatMacro(totals.protein)} · Ж {formatMacro(totals.fat)} · У{" "}
            {formatMacro(totals.carbs)}
          </span>
          <span className="font-num shrink-0 text-sm font-bold">
            {formatKcal(totals.kcal)}{" "}
            <span className="font-sans text-xs font-medium text-muted-foreground">
              ккал
            </span>
          </span>
        </div>
      ) : null}
    </div>
  );
}
