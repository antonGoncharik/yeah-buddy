"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { type FoodLabelResult, formatLabelMacro } from "@/entities/ai";
import {
  parseNonneg,
  readFoodPayload,
  toFormState,
  toPayload,
} from "@/entities/food";
import type { Food, FoodState } from "@/entities/nutrition";
import { calcKcalFromMacros } from "@/entities/nutrition";
import { postJson } from "@/shared/api";
import { CHECK_FIELDS, LOAD_FAILED } from "@/shared/lib/core";
import { handleNumericEnter } from "@/shared/lib/form";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { FoodFormField, FoodMacrosFields } from "./food-form-fields";
import { LabelScanCard } from "./label-scan-card";
import {
  showUnknownBarcodeLump,
  unknownBarcodeLead,
} from "./unknown-barcode-offer";

export function UnknownBarcodeCard({
  ean,
  lumpHref,
  onSaved,
}: {
  ean: string;
  lumpHref?: string;
  onSaved: (food: Food) => void | Promise<void>;
}) {
  const [name, setName] = useState("");
  const [protein, setProtein] = useState("");
  const [fat, setFat] = useState("");
  const [carbs, setCarbs] = useState("");
  const [state, setState] = useState<FoodState>("as_is");
  const [portionG, setPortionG] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [labelApplied, setLabelApplied] = useState(false);
  const proteinValue = protein.trim() === "" ? null : parseNonneg(protein);
  const fatValue = fat.trim() === "" ? null : parseNonneg(fat);
  const carbsValue = carbs.trim() === "" ? null : parseNonneg(carbs);
  const autoKcal =
    proteinValue == null || fatValue == null || carbsValue == null
      ? null
      : calcKcalFromMacros(proteinValue, fatValue, carbsValue);
  const form = {
    ...toFormState(),
    name,
    state,
    protein_per_100: protein,
    fat_per_100: fat,
    carbs_per_100: carbs,
    default_portion_g: portionG,
  };

  function applyLabel(label: FoodLabelResult) {
    setLabelApplied(true);
    if (name.trim() === "" && label.name) {
      setName(label.name);
    }
    setProtein(formatLabelMacro(label.protein_per_100));
    setFat(formatLabelMacro(label.fat_per_100));
    setCarbs(formatLabelMacro(label.carbs_per_100));
    if (label.state) {
      setState(label.state);
    }
    if (label.portion_g != null) {
      setPortionG(String(label.portion_g));
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = toPayload(form, autoKcal);
    if (!payload) {
      setError(CHECK_FIELDS);
      return;
    }

    setError(null);
    setSaving(true);
    try {
      const data = await postJson("/api/foods", {
        ...payload,
        barcode: ean,
      });
      const food = readFoodPayload(data);
      if (!food) {
        throw new Error(LOAD_FAILED);
      }
      await onSaved(food);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : LOAD_FAILED);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      className="card-surface animate-rise flex flex-col gap-4 px-5 py-4"
      onSubmit={(event) => void onSubmit(event)}
    >
      <div>
        <p className="text-base font-medium">Своя пачка</p>
        <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
          {unknownBarcodeLead(labelApplied)}
        </p>
        <p className="mt-2 text-sm tabular-nums tracking-wide text-muted-foreground">
          {ean}
        </p>
      </div>
      <LabelScanCard embedded onScanned={applyLabel} disabled={saving} />
      <FoodFormField label="Название">
        <Input
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={handleNumericEnter}
          enterKeyHint="next"
          className="h-12 text-base"
        />
      </FoodFormField>
      <FoodMacrosFields
        form={form}
        autoKcal={autoKcal}
        onChange={(patch) => {
          if (patch.protein_per_100 != null) {
            setProtein(patch.protein_per_100);
          }
          if (patch.fat_per_100 != null) {
            setFat(patch.fat_per_100);
          }
          if (patch.carbs_per_100 != null) {
            setCarbs(patch.carbs_per_100);
          }
        }}
      />
      {error ? (
        <p className="text-base leading-snug text-destructive">{error}</p>
      ) : null}
      <Button type="submit" className="h-12 text-base" disabled={saving}>
        {saving ? "Запоминаю…" : "Запомнить пачку"}
      </Button>
      {showUnknownBarcodeLump({
        hasLump: Boolean(lumpHref),
        labelApplied,
        saving,
      }) && lumpHref ? (
        <Link
          href={lumpHref}
          className="text-center text-base font-medium text-primary"
        >
          Только эту порцию
        </Link>
      ) : null}
    </form>
  );
}
