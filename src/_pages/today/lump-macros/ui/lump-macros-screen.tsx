"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { LUMP_KCAL_MAX, LUMP_MACRO_MAX, LUMP_NAME_MAX } from "@/entities/day";
import { parseNonneg } from "@/entities/food";
import {
  calcKcalFromMacros,
  formatKcal,
  formatMacro,
} from "@/entities/nutrition";
import { handleNumericEnter } from "@/shared/lib/form";
import { haptic } from "@/shared/lib/telegram";
import { AnimatedNumber } from "@/shared/ui/animated-number";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { StickyActions } from "@/shared/ui/sticky-actions";
import { addLumpMealItem } from "@/widgets/day";
import { FoodFormField } from "@/widgets/foods";

export function LumpMacrosCreate({
  mealId,
  date,
  initialName,
  backHref,
  doneHref,
}: {
  mealId: string;
  date: string;
  initialName: string;
  backHref: string;
  doneHref: string;
}) {
  return (
    <LumpMacrosScreen
      initialName={initialName}
      backHref={backHref}
      doneHref={doneHref}
      save={async (input) => {
        await addLumpMealItem({ mealId, date, input });
      }}
    />
  );
}

export function LumpMacrosScreen({
  initialName,
  initialProtein = "",
  initialFat = "",
  initialCarbs = "",
  initialKcal = "",
  save,
  doneHref,
  readOnly = false,
}: {
  initialName: string;
  initialProtein?: string;
  initialFat?: string;
  initialCarbs?: string;
  initialKcal?: string;
  save?: (input: {
    name: string;
    protein: number;
    fat: number;
    carbs: number;
    kcal?: number;
  }) => Promise<void>;
  backHref: string;
  doneHref: string;
  readOnly?: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [protein, setProtein] = useState(initialProtein);
  const [fat, setFat] = useState(initialFat);
  const [carbs, setCarbs] = useState(initialCarbs);
  const [kcal, setKcal] = useState(initialKcal);
  const [error, setError] = useState<string | null>(null);

  const parsed = useMemo(() => {
    const nextName = name.trim();
    const nextProtein = parseOptionalMacro(protein);
    const nextFat = parseOptionalMacro(fat);
    const nextCarbs = parseOptionalMacro(carbs);
    const nextKcal = parseOptionalMacro(kcal);
    if (
      nextName === "" ||
      nextName.length > LUMP_NAME_MAX ||
      nextProtein == null ||
      nextFat == null ||
      nextCarbs == null ||
      nextKcal == null ||
      nextProtein > LUMP_MACRO_MAX ||
      nextFat > LUMP_MACRO_MAX ||
      nextCarbs > LUMP_MACRO_MAX ||
      nextKcal > LUMP_KCAL_MAX
    ) {
      return null;
    }
    const fromMacros = calcKcalFromMacros(nextProtein, nextFat, nextCarbs);
    const eatenKcal = fromMacros > 0 ? fromMacros : nextKcal;
    if (eatenKcal <= 0) {
      return null;
    }
    return {
      name: nextName,
      protein: nextProtein,
      fat: nextFat,
      carbs: nextCarbs,
      kcal: eatenKcal,
      kcalOnly: fromMacros <= 0,
    };
  }, [carbs, fat, kcal, name, protein]);

  async function onSave() {
    if (readOnly || !save) {
      return;
    }
    if (!parsed) {
      haptic("warn");
      setError("Напиши название и БЖУ или только калории.");
      return;
    }

    setError(null);
    haptic("commit");
    const pending = save({
      name: parsed.name,
      protein: parsed.protein,
      fat: parsed.fat,
      carbs: parsed.carbs,
      kcal: parsed.kcalOnly ? parsed.kcal : undefined,
    });
    router.push(doneHref);
    void pending;
  }

  const liveMacros = useMemo(() => {
    const p = Math.max(0, parseOptionalMacro(protein) ?? 0);
    const f = Math.max(0, parseOptionalMacro(fat) ?? 0);
    const c = Math.max(0, parseOptionalMacro(carbs) ?? 0);
    const k = Math.max(0, parseOptionalMacro(kcal) ?? 0);
    const fromMacros = calcKcalFromMacros(p, f, c);
    const totalKcal = fromMacros > 0 ? fromMacros : k;
    const macroSum = p * 4 + f * 9 + c * 4;
    return { p, f, c, totalKcal, macroSum };
  }, [carbs, fat, kcal, protein]);

  return (
    <form
      className="screen-pad-x flex flex-col gap-4 pb-28"
      onSubmit={(event) => {
        event.preventDefault();
        void onSave();
      }}
    >
      <section className="card-surface flex flex-col gap-3 px-4 py-4">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-sm font-medium text-muted-foreground">
            Разовая запись
          </span>
          <p className="flex items-baseline gap-1.5">
            <AnimatedNumber
              value={liveMacros.totalKcal}
              format={formatKcal}
              className="font-num text-3xl font-bold"
            />
            <span className="text-sm font-medium text-muted-foreground">
              ккал
            </span>
          </p>
        </div>
        {liveMacros.macroSum > 0 ? (
          <>
            <div className="flex h-2 overflow-hidden rounded-full bg-muted/70">
              {liveMacros.p > 0 ? (
                <div
                  className="h-full bg-[var(--macro-protein)] transition-[flex-grow] duration-200"
                  style={{ flexGrow: liveMacros.p * 4 }}
                />
              ) : null}
              {liveMacros.f > 0 ? (
                <div
                  className="h-full bg-[var(--macro-fat)] transition-[flex-grow] duration-200"
                  style={{ flexGrow: liveMacros.f * 9 }}
                />
              ) : null}
              {liveMacros.c > 0 ? (
                <div
                  className="h-full bg-[var(--macro-carbs)] transition-[flex-grow] duration-200"
                  style={{ flexGrow: liveMacros.c * 4 }}
                />
              ) : null}
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="surface-inset px-2 py-1.5">
                <span className="text-muted-foreground">Б </span>
                <span className="font-num font-semibold">
                  {formatMacro(liveMacros.p)} г
                </span>
              </div>
              <div className="surface-inset px-2 py-1.5">
                <span className="text-muted-foreground">Ж </span>
                <span className="font-num font-semibold">
                  {formatMacro(liveMacros.f)} г
                </span>
              </div>
              <div className="surface-inset px-2 py-1.5">
                <span className="text-muted-foreground">У </span>
                <span className="font-num font-semibold">
                  {formatMacro(liveMacros.c)} г
                </span>
              </div>
            </div>
          </>
        ) : (
          <p className="text-sm leading-snug text-muted-foreground">
            Белки, жиры и углеводы порции — или просто калории. В общий каталог
            продуктов запись не попадёт.
          </p>
        )}
      </section>

      <section className="card-surface flex flex-col gap-4 px-4 py-4">
        <FoodFormField label="Что это">
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={readOnly ? undefined : handleNumericEnter}
            className="h-12 text-base"
            readOnly={readOnly}
            maxLength={LUMP_NAME_MAX}
            placeholder="Бургер, шаурма…"
            enterKeyHint="next"
            autoComplete="off"
            autoFocus={!readOnly && initialName.trim() === ""}
          />
        </FoodFormField>
        <div className="grid grid-cols-3 gap-2.5">
          <FoodFormField label="Белки">
            <Input
              inputMode="decimal"
              enterKeyHint="next"
              value={protein}
              onChange={(event) => setProtein(event.target.value)}
              onKeyDown={readOnly ? undefined : handleNumericEnter}
              className="font-num h-12 text-base"
              readOnly={readOnly}
              autoFocus={!readOnly && initialName.trim() !== ""}
            />
          </FoodFormField>
          <FoodFormField label="Жиры">
            <Input
              inputMode="decimal"
              enterKeyHint="next"
              value={fat}
              onChange={(event) => setFat(event.target.value)}
              onKeyDown={readOnly ? undefined : handleNumericEnter}
              className="font-num h-12 text-base"
              readOnly={readOnly}
            />
          </FoodFormField>
          <FoodFormField label="Углеводы">
            <Input
              inputMode="decimal"
              enterKeyHint="done"
              value={carbs}
              onChange={(event) => setCarbs(event.target.value)}
              onKeyDown={readOnly ? undefined : handleNumericEnter}
              className="font-num h-12 text-base"
              readOnly={readOnly}
            />
          </FoodFormField>
        </div>
        <FoodFormField label="Ккал, если БЖУ неизвестны">
          <Input
            inputMode="decimal"
            enterKeyHint="done"
            value={kcal}
            onChange={(event) => setKcal(event.target.value)}
            onKeyDown={readOnly ? undefined : handleNumericEnter}
            className="font-num h-12 text-base"
            readOnly={readOnly}
            placeholder="350"
          />
        </FoodFormField>
      </section>
      {error ? (
        <p className="text-base leading-snug text-destructive">{error}</p>
      ) : null}

      {readOnly || !save ? null : (
        <StickyActions>
          <Button type="submit" className="h-14 w-full text-lg">
            Записать
          </Button>
        </StickyActions>
      )}
    </form>
  );
}

function parseOptionalMacro(raw: string): number | null {
  if (raw.trim() === "") {
    return 0;
  }
  return parseNonneg(raw);
}
