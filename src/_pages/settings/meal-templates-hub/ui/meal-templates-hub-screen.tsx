"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fitGramsConfirm,
  macroGoalsFromSettings,
  type RationId,
  rationById,
  readMealTemplatesPayload,
  reviewVisibleTemplates,
  visibleTemplateFitItems,
  writeCachedTemplate,
} from "@/entities/food";
import type { DayType, MealTemplateDetail } from "@/entities/nutrition";
import {
  DAY_TEMPLATE_TITLES,
  formatKcal,
  sumMealItems,
} from "@/entities/nutrition";
import type { UserSettings } from "@/entities/user";
import { gymFeaturesEnabled, readSettingsPayload } from "@/entities/user";
import { MEAL_TEMPLATES_LABEL } from "@/entities/workout";
import { cachedGet, postJson, writeJson } from "@/shared/api";
import { LOAD_FAILED, useFirstLoad } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { AppHeader } from "@/shared/ui/app-header";
import { Button } from "@/shared/ui/button";
import { useConfirm } from "@/shared/ui/confirm-provider";
import { DayTypeMark } from "@/shared/ui/day-type-mark";
import { NavRow } from "@/shared/ui/nav-row";
import { ScreenError, ScreenLoading } from "@/shared/ui/screen-status";
import { SectionHeading } from "@/shared/ui/section-heading";
import { StickyActions } from "@/shared/ui/sticky-actions";
import { RationCards, TemplateReview } from "@/widgets/food";
import { PublishPackButton } from "@/widgets/share";

const CARDS: Array<{ dayType: DayType; hint: string }> = [
  {
    dayType: "rest",
    hint: "На день без зала",
  },
  {
    dayType: "training",
    hint: "На день с залом",
  },
];

export function MealTemplatesHubScreen() {
  const confirm = useConfirm();
  const [templates, setTemplates] = useState<MealTemplateDetail[]>([]);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [applying, setApplying] = useState<RationId | null>(null);
  const [fitting, setFitting] = useState(false);
  const [asking, setAsking] = useState(false);
  const [modelAnswer, setModelAnswer] = useState<string | null>(null);
  const { loading, begin, done } = useFirstLoad();
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    begin();
    setError(null);

    try {
      const [templatesOk] = await Promise.all([
        cachedGet(
          "/api/meal-templates",
          (data) => {
            const list = readTemplates(data);
            if (!list) {
              return false;
            }
            setTemplates(list);
            return true;
          },
          () => done(true),
        ).then(
          () => true,
          () => false,
        ),
        cachedGet(
          "/api/settings",
          (data) => {
            const loaded = readSettingsPayload(data);
            if (!loaded) {
              return false;
            }
            setSettings(loaded);
            return true;
          },
          () => done(true),
        ).then(
          () => true,
          () => false,
        ),
      ]);
      if (!templatesOk) {
        throw new Error(LOAD_FAILED);
      }
      done(true);
    } catch {
      setError(LOAD_FAILED);
      setTemplates([]);
      done(false);
    }
  }, [begin, done]);

  useEffect(() => {
    void load();
  }, [load]);

  async function applyRationChoice(id: RationId) {
    const preset = rationById(id);
    if (!preset || applying) {
      return;
    }
    const dirty = templates.some((row) => row.items.length > 0);
    if (dirty) {
      const ok = await confirm({
        message: `Подставить «${preset.name}»? Состав обоих дней заменится. Записи в дневнике останутся.`,
        confirmLabel: "Подставить",
        cancelLabel: "Оставить",
      });
      if (!ok) {
        return;
      }
    }

    setApplying(id);
    setError(null);
    try {
      const data = await postJson("/api/meal-rations", { id });
      const list = readTemplates(data);
      if (!list) {
        throw new Error(LOAD_FAILED);
      }
      setTemplates(list);
      setModelAnswer(null);
      writeJson("/api/meal-templates", { templates: list });
      for (const template of list) {
        writeCachedTemplate(template.day_type, template);
      }
      haptic("success");
    } catch (caught) {
      haptic("error");
      setError(caught instanceof Error ? caught.message : LOAD_FAILED);
    } finally {
      setApplying(null);
    }
  }

  async function fitTemplates() {
    if (!settings || fitting || applying) {
      return;
    }
    const review = reviewVisibleTemplates(
      templates,
      settings,
      gymFeaturesEnabled(settings),
    );
    if (review.fitDays.length === 0) {
      return;
    }
    const ok = await confirm({
      message: fitGramsConfirm(review.fitDays.length),
      confirmLabel: "Подогнать",
      cancelLabel: "Оставить",
    });
    if (!ok) {
      return;
    }

    setFitting(true);
    setError(null);
    try {
      const data = await postJson(
        "/api/meal-templates/fit",
        review.fitDays.length === 1 ? { dayType: review.fitDays[0] } : {},
      );
      const list = readTemplates(data);
      if (!list) {
        throw new Error(LOAD_FAILED);
      }
      setTemplates(list);
      setModelAnswer(null);
      writeJson("/api/meal-templates", { templates: list });
      for (const template of list) {
        writeCachedTemplate(template.day_type, template);
      }
      haptic("success");
    } catch (caught) {
      haptic("error");
      setError(caught instanceof Error ? caught.message : LOAD_FAILED);
    } finally {
      setFitting(false);
    }
  }

  async function askModel() {
    if (asking || fitting || applying) {
      return;
    }
    setAsking(true);
    setError(null);
    try {
      const data = await postJson("/api/ai/meal-template", {});
      if (
        data &&
        typeof data === "object" &&
        "answer" in data &&
        typeof (data as { answer: unknown }).answer === "string"
      ) {
        setModelAnswer((data as { answer: string }).answer);
        haptic("success");
      } else {
        throw new Error(LOAD_FAILED);
      }
    } catch (caught) {
      haptic("error");
      setError(caught instanceof Error ? caught.message : LOAD_FAILED);
    } finally {
      setAsking(false);
    }
  }

  const goals = settings ? macroGoalsFromSettings(settings) : null;
  const hasTemplateFood = templates.some(
    (template) => visibleTemplateFitItems(template).length > 0,
  );
  const review =
    settings && templates.length > 0
      ? reviewVisibleTemplates(
          templates,
          settings,
          gymFeaturesEnabled(settings),
        )
      : null;

  const visibleCards = CARDS.filter(
    (card) => settings?.gym_enabled !== false || card.dayType === "rest",
  );

  return (
    <div className="flex flex-col gap-4">
      <AppHeader title={MEAL_TEMPLATES_LABEL} backHref="/settings" />

      <div className="screen-pad-x flex flex-col gap-4 pb-28">
        <p className="text-sm leading-relaxed text-muted-foreground">
          Новый день скопирует этот состав. Уже записанное в дневнике не
          изменится.
        </p>

        {loading ? <ScreenLoading /> : null}

        {!loading && error && templates.length === 0 ? (
          <ScreenError message={error} onRetry={() => void load()} />
        ) : null}

        {!loading && templates.length > 0
          ? visibleCards.map((card, index) => {
              const template = templates.find(
                (row) => row.day_type === card.dayType,
              );
              const totals = template
                ? sumMealItems(template.items)
                : { kcal: 0 };
              const empty = !template || template.items.length === 0;

              return (
                <NavRow
                  key={card.dayType}
                  href={`/settings/meals/${card.dayType}`}
                  title={DAY_TEMPLATE_TITLES[card.dayType]}
                  hint={
                    empty
                      ? `Пока пусто. ${card.hint}`
                      : `${formatKcal(totals.kcal)} ккал · ${card.hint}`
                  }
                  icon={<DayTypeMark training={card.dayType === "training"} />}
                  className="card-surface animate-rise px-4 py-3.5 hover:bg-muted/30"
                  style={{ animationDelay: `${index * 50}ms` }}
                />
              );
            })
          : null}

        {!loading && review && review.lines.length > 0 ? (
          <section className="flex flex-col gap-3">
            <SectionHeading
              title="Как собран"
              hint="Сверка с целями. Продукты те же."
            />
            <TemplateReview
              lines={review.lines}
              fitLabel={review.fitDays.length > 0 ? "Подогнать граммы" : null}
              disabled={fitting || applying != null || asking}
              pending={fitting}
              onFit={() => void fitTemplates()}
            />
            {hasTemplateFood ? (
              <Button
                type="button"
                variant="secondary"
                className="h-12 w-full text-base"
                disabled={asking || fitting || applying != null}
                onClick={() => void askModel()}
              >
                {asking ? "Смотрю…" : "Оценить моделью"}
              </Button>
            ) : null}
            {modelAnswer ? (
              <div className="card-surface border-primary/20 px-4 py-3.5">
                <p className="whitespace-pre-wrap text-base leading-relaxed">
                  {modelAnswer}
                </p>
              </div>
            ) : null}
            {hasTemplateFood ? (
              <p className="text-sm text-muted-foreground">
                Модель смотрит состав обоих дней. Это один вопрос из лимита
                «Спросить».
              </p>
            ) : null}
          </section>
        ) : null}

        {!loading && templates.length > 0 ? (
          <section className="flex flex-col gap-2">
            <SectionHeading
              title="Готовые рационы"
              hint="Подставим оба дня и подгоним граммы под цели."
            />
            <RationCards
              selected={applying}
              goals={goals}
              disabled={applying != null}
              onPick={(id) => void applyRationChoice(id)}
            />
            {error ? (
              <p className="text-center text-base text-destructive">{error}</p>
            ) : null}
          </section>
        ) : null}
      </div>

      {!loading && templates.length > 0 ? (
        <StickyActions>
          <PublishPackButton kind="meals" from="meals" />
        </StickyActions>
      ) : null}
    </div>
  );
}

function readTemplates(data: unknown): MealTemplateDetail[] | null {
  return readMealTemplatesPayload(data);
}
