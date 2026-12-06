"use client";

import { ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatKcal, formatMacro } from "@/entities/nutrition";
import { PasskeySettings } from "@/features/browser-auth";
import { cn } from "@/shared/lib/core";
import { AppHeader } from "@/shared/ui/app-header";
import {
  ChartDoodle,
  DumbbellDoodle,
  FriendsDoodle,
  MacroDoodle,
  MealDayDoodle,
  SlidersDoodle,
} from "@/shared/ui/doodles";
import { MarkBadge } from "@/shared/ui/mark-badge";
import { NavRow } from "@/shared/ui/nav-row";
import { ScreenError } from "@/shared/ui/screen-status";
import { SectionHeading } from "@/shared/ui/section-heading";
import { useTheme } from "@/shared/ui/theme-provider";
import { SettingsAccessSection } from "./settings-access-section";
import { SettingsAccount } from "./settings-account";
import { SettingsAppearanceSection } from "./settings-appearance-section";
import { SettingsContactSection } from "./settings-contact-section";
import {
  SettingsFoodNavRows,
  SettingsGuideNavRow,
} from "./settings-food-nav-section";
import { SettingsGoalsForm } from "./settings-goals-form";
import { SettingsGymModeSection } from "./settings-gym-mode-section";
import {
  SettingsGoalsSkeleton,
  SettingsGymSkeleton,
  SettingsMenuSkeleton,
  SettingsPrivacySkeleton,
  SettingsRemindersSkeleton,
} from "./settings-loading-skeleton";
import { SettingsPauseSection } from "./settings-pause-section";
import { SettingsRemindersSection } from "./settings-reminders-section";
import { SettingsSyncFailures } from "./settings-sync-failures";
import {
  type SettingsPanel,
  useSettingsPanelHistory,
} from "./use-settings-panel-history";
import { useSettingsScreen } from "./use-settings-screen";

const PANEL_HEADER_CLASS = [
  "sticky top-0 z-30 -mt-[var(--app-safe-top)]",
  "border-b border-border/60 bg-background/95 backdrop-blur-md",
  "pt-[calc(var(--app-safe-top)+1rem)]",
].join(" ");

const PANEL_TITLES: Record<SettingsPanel, string> = {
  goals: "Цели",
  food: "Еда",
  gym: "Зал",
  people: "Люди",
  look: "Вид и бот",
  data: "Данные",
};

export function SettingsScreen() {
  const { theme, setTheme } = useTheme();
  const { panel, openPanel, closePanel } = useSettingsPanelHistory();
  const {
    form,
    bodyWeight,
    loading,
    error,
    saved,
    saving,
    restKcal,
    trainingKcal,
    load,
    onSubmit,
    updateField,
    updateSex,
    updateGoal,
    updateTrainingAge,
    updateActivity,
    updateGoalPace,
    onRecount,
    setReminders,
    setGymEnabled,
    setTimezone,
    setReminderHour,
    setNoticeFlag,
    setQuietHours,
  } = useSettingsScreen();
  const [now, setNow] = useState<Date | null>(null);
  const prevPanelRef = useRef<SettingsPanel | null>(panel);
  const panelAnimClass =
    panel !== prevPanelRef.current
      ? panel != null
        ? "animate-panel-in"
        : "animate-panel-back"
      : undefined;

  useEffect(() => {
    prevPanelRef.current = panel;
  }, [panel]);

  useEffect(() => {
    setNow(new Date());
  }, []);

  const goalLines =
    form == null
      ? null
      : form.gym_enabled
        ? [
            `Отдых: ${restKcal == null ? "—" : formatKcal(restKcal)} / Б ${formatMacro(Number(form.rest_protein) || 0)}`,
            `Тренировка: ${trainingKcal == null ? "—" : formatKcal(trainingKcal)} / Б ${formatMacro(Number(form.training_protein) || 0)}`,
          ]
        : [
            `${restKcal == null ? "—" : formatKcal(restKcal)} / Б ${formatMacro(Number(form.rest_protein) || 0)}`,
          ];

  return (
    <div className="flex flex-col gap-4">
      <AppHeader
        title={panel ? PANEL_TITLES[panel] : "Настройки"}
        onBack={panel ? closePanel : undefined}
        className={panel ? PANEL_HEADER_CLASS : undefined}
      />

      <div
        key={panel ?? "root"}
        className={cn(
          "screen-pad-x flex flex-col gap-5 pb-4",
          panelAnimClass,
          panel === "goals" && "pb-[var(--app-field-scroll-pad)]",
        )}
      >
        {!loading && error && !form ? (
          <ScreenError message={error} onRetry={() => void load()} />
        ) : null}

        {panel == null ? (
          <>
            {loading ? <SettingsGoalsSkeleton /> : null}
            {loading ? <SettingsMenuSkeleton /> : null}
            {!loading && form && goalLines ? (
              <button
                type="button"
                className="card-surface group animate-rise flex items-center gap-3.5 border-primary/20 bg-[color-mix(in_oklch,var(--primary)_5%,var(--card))] px-4 py-4 text-left transition-[background-color,transform] duration-200 ease-[var(--ease-out-soft)] hover:bg-[color-mix(in_oklch,var(--primary)_9%,var(--card))] active:scale-[0.99]"
                onClick={() => openPanel("goals")}
              >
                <MarkBadge>
                  <MacroDoodle className="size-5" />
                </MarkBadge>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold tracking-[0.04em] text-muted-foreground uppercase">
                    Цели на день
                  </span>
                  {goalLines.map((line) => (
                    <span
                      key={line}
                      className="font-num mt-0.5 block text-[0.9375rem] font-semibold"
                    >
                      {line}
                    </span>
                  ))}
                </span>
                <ChevronRight
                  className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden
                />
              </button>
            ) : null}
            {!loading ? (
              <div className="card-surface divide-y divide-border/35 px-4 py-1.5">
                <NavRow
                  title="Еда"
                  hint="Шаблон и свои продукты"
                  icon={<MealDayDoodle />}
                  onClick={() => openPanel("food")}
                />
                <NavRow
                  title="Зал"
                  hint="Вкладка тренировок"
                  icon={<DumbbellDoodle />}
                  onClick={() => openPanel("gym")}
                />
                <NavRow
                  title="Люди"
                  hint="Тренер, пара, паки"
                  icon={<FriendsDoodle />}
                  onClick={() => openPanel("people")}
                />
                <NavRow
                  title="Вид и бот"
                  hint="Тема и напоминания"
                  icon={<SlidersDoodle className="size-4.5" />}
                  onClick={() => openPanel("look")}
                />
                <NavRow
                  title="Данные"
                  hint="Пауза, экспорт, удаление"
                  icon={<ChartDoodle />}
                  onClick={() => openPanel("data")}
                />
              </div>
            ) : null}
          </>
        ) : null}

        {panel === "goals" && loading ? <SettingsGoalsSkeleton /> : null}
        {panel === "goals" && !loading && form ? (
          <SettingsGoalsForm
            form={form}
            restKcal={restKcal}
            trainingKcal={trainingKcal}
            bodyWeight={bodyWeight}
            error={error}
            saved={saved}
            saving={saving}
            onSubmit={onSubmit}
            updateField={updateField}
            updateSex={updateSex}
            updateGoal={updateGoal}
            updateTrainingAge={updateTrainingAge}
            updateActivity={updateActivity}
            updateGoalPace={updateGoalPace}
            onRecount={onRecount}
            showTrainingGoals={form.gym_enabled}
          />
        ) : null}

        {panel === "food" ? (
          <section className="flex flex-col gap-2">
            <SettingsGuideNavRow />
            <SettingsFoodNavRows />
          </section>
        ) : null}

        {panel === "gym" && loading ? <SettingsGymSkeleton /> : null}
        {panel === "gym" && !loading && form ? (
          <SettingsGymModeSection
            gymEnabled={form.gym_enabled}
            onChange={(enabled) => void setGymEnabled(enabled)}
          />
        ) : null}

        {panel === "people" ? <SettingsAccessSection /> : null}

        {panel === "look" ? (
          <>
            <SettingsAppearanceSection theme={theme} setTheme={setTheme} />
            {loading ? <SettingsRemindersSkeleton /> : null}
            {!loading && form ? (
              <SettingsRemindersSection
                form={form}
                now={now}
                error={error}
                showGoals={false}
                onTimezone={(timezone) => void setTimezone(timezone)}
                onReminderHour={(hour) => void setReminderHour(hour)}
                onReminders={(enabled) => void setReminders(enabled)}
                onWeeklyDigest={(enabled) =>
                  void setNoticeFlag("weekly_digest_enabled", enabled)
                }
                onMonthlyReport={(enabled) =>
                  void setNoticeFlag("monthly_report_enabled", enabled)
                }
                onPrPush={(enabled) =>
                  void setNoticeFlag("pr_push_enabled", enabled)
                }
                onWeighIn={(enabled) =>
                  void setNoticeFlag("weigh_in_enabled", enabled)
                }
                onStreak={(enabled) =>
                  void setNoticeFlag("streak_reminder_enabled", enabled)
                }
                onQuietHours={(from, to) => void setQuietHours(from, to)}
              />
            ) : null}
          </>
        ) : null}

        {panel === "data" ? (
          <>
            <SettingsPauseSection />
            <PasskeySettings />
            {loading ? <SettingsPrivacySkeleton /> : null}
            {!loading && form ? (
              <section className="flex flex-col gap-2">
                <SectionHeading title="Данные и приватность" />
                <SettingsSyncFailures />
                <SettingsAccount />
              </section>
            ) : null}
            <SettingsContactSection />
          </>
        ) : null}
      </div>
    </div>
  );
}
