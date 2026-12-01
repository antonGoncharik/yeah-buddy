"use client";

import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import type { OnboardingStep } from "@/features/onboarding";
import { cn } from "@/shared/lib/core";
import { TelegramBackButton } from "@/shared/ui/telegram-back-button";

export function OnboardingStepShell({
  canGoBack,
  onBack,
  progressLabel,
  stepDots,
  title,
  subtitle,
  showSticky,
  sticky,
  children,
}: {
  canGoBack: boolean;
  onBack: () => void;
  progressLabel?: string | null;
  stepDots?: ReactNode;
  title: string;
  subtitle?: string | null;
  showSticky: boolean;
  sticky: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex h-[var(--app-viewport-height)] min-h-0 flex-col">
      {canGoBack ? <TelegramBackButton onBack={onBack} /> : null}
      <header className="screen-pad-x shrink-0 py-3.5">
        <div className="flex items-start gap-2.5">
          {canGoBack ? (
            <button
              type="button"
              className="flex size-11 shrink-0 items-center justify-center rounded-xl text-foreground transition-[background-color,transform] duration-200 ease-[var(--ease-out-soft)] hover:bg-muted active:scale-95 motion-reduce:transition-none"
              aria-label="Назад"
              onClick={onBack}
            >
              <ChevronLeft className="size-6" />
            </button>
          ) : null}
          <div className="min-w-0 flex-1">
            {progressLabel || stepDots ? (
              <div className="flex items-center justify-between gap-2">
                {progressLabel ? (
                  <p className="font-num text-xs font-medium tracking-tight text-muted-foreground">
                    {progressLabel}
                  </p>
                ) : (
                  <span className="min-w-0 flex-1" />
                )}
                {stepDots}
              </div>
            ) : null}
            <h1 className="mt-1 truncate text-2xl font-semibold tracking-tight">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-1 line-clamp-2 text-[0.9375rem] leading-relaxed text-muted-foreground">
                {subtitle}
              </p>
            ) : null}
          </div>
        </div>
      </header>

      <div className="screen-pad-x min-h-0 flex-1 overflow-y-auto overscroll-contain pb-5">
        <div className="flex min-h-full flex-col">
          {children}
          {showSticky && sticky ? (
            <div className="mt-4 flex shrink-0 flex-col gap-2">{sticky}</div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** Tap targets sit in the lower-middle of the screen — comfortable one-handed reach. */
export function OnboardingThumbZone({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-1 flex-col justify-center pt-1 pb-[clamp(1.75rem,14vh,6rem)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function OnboardingStepDots({
  steps,
  current,
}: {
  steps: OnboardingStep[];
  current: OnboardingStep;
}) {
  return (
    <div className="flex shrink-0 items-center gap-1.5" aria-hidden>
      {steps.map((id) => (
        <span
          key={id}
          className={cn(
            "h-1.5 rounded-full transition-[width,background-color] duration-300 ease-[var(--ease-out-soft)] motion-reduce:transition-none",
            id === current ? "w-5 bg-primary" : "w-1.5 bg-muted-foreground/28",
          )}
        />
      ))}
    </div>
  );
}
