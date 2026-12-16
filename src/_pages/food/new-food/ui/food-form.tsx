"use client";

import { useEffect, useState } from "react";
import {
  clearPendingFoodLabel,
  type FoodLabelResult,
  peekPendingFoodLabel,
} from "@/entities/ai";
import { GramsStepperInput } from "@/entities/food";
import type { Food } from "@/entities/nutrition";
import { handleNumericEnter, sanitizeDecimalDraft } from "@/shared/lib/form";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  FoodFormField,
  FoodMacrosFields,
  FoodStatePicker,
  FoodYieldFields,
  LabelScanCard,
} from "@/widgets/foods";
import { applyFoodLabel } from "./apply-food-label";
import { useFoodForm } from "./use-food-form";

export function FoodForm({
  food,
  afterCreateHref,
}: {
  food?: Food;
  afterCreateHref?: (foodId: string) => string;
}) {
  const {
    form,
    setForm,
    error,
    saving,
    deleting,
    autoKcal,
    onSubmit,
    onDelete,
  } = useFoodForm({ food, afterCreateHref });
  const [seededRemaining, setSeededRemaining] = useState<
    number | null | undefined
  >(undefined);

  useEffect(() => {
    if (food) {
      return;
    }
    const pending = peekPendingFoodLabel();
    if (!pending) {
      return;
    }
    setForm((current) => applyFoodLabel(current, pending));
    setSeededRemaining(pending.remaining);
    const timer = window.setTimeout(() => {
      clearPendingFoodLabel();
    }, 0);
    return () => {
      window.clearTimeout(timer);
    };
  }, [food, setForm]);

  function patch(next: Partial<typeof form>) {
    setForm((current) => ({ ...current, ...next }));
  }

  function applyLabel(label: FoodLabelResult) {
    setForm((current) => applyFoodLabel(current, label));
  }

  return (
    <form className="animate-rise flex flex-col gap-2.5" onSubmit={onSubmit}>
      <LabelScanCard
        onScanned={applyLabel}
        disabled={saving || deleting}
        seededRemaining={seededRemaining}
      />

      <FoodFormField label="Название">
        <Input
          required
          value={form.name}
          onChange={(event) => patch({ name: event.target.value })}
          onKeyDown={handleNumericEnter}
          enterKeyHint="next"
          className="h-11 text-base"
        />
      </FoodFormField>

      <FoodStatePicker
        value={form.state}
        onChange={(state) => patch({ state })}
      />

      <label className="flex min-h-10 items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          checked={form.is_favorite}
          onChange={(event) => patch({ is_favorite: event.target.checked })}
          className="size-4"
        />
        Избранное
      </label>

      <FoodMacrosFields form={form} autoKcal={autoKcal} onChange={patch} />

      <FoodFormField label="Порция, г">
        <GramsStepperInput
          size="md"
          value={form.default_portion_g}
          aria-label="Порция, г"
          onChange={(value) =>
            patch({
              default_portion_g: sanitizeDecimalDraft(value),
              default_portion_label: "",
            })
          }
        />
      </FoodFormField>

      <FoodYieldFields form={form} onChange={patch} />

      {error ? (
        <p className="text-base leading-snug text-destructive">{error}</p>
      ) : null}

      {food ? (
        <Button
          type="button"
          variant="ghost"
          className="h-11 text-base leading-snug text-destructive"
          disabled={saving || deleting}
          onClick={() => void onDelete()}
        >
          {deleting ? "Удаление…" : "Удалить продукт"}
        </Button>
      ) : null}

      <Button
        type="submit"
        className="mt-1 h-12 w-full text-base"
        disabled={saving || deleting}
      >
        {saving ? "Сохранение…" : "Сохранить"}
      </Button>
    </form>
  );
}
