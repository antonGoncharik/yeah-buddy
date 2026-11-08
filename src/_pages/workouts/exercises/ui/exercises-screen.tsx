"use client";

import { Plus, X } from "lucide-react";
import Link from "next/link";
import { cn, EXERCISES_EMPTY } from "@/shared/lib/core";
import { AppHeader } from "@/shared/ui/app-header";
import { Button, buttonVariants } from "@/shared/ui/button";
import { DumbbellDoodle } from "@/shared/ui/doodles";
import { EmptyNote } from "@/shared/ui/empty-note";
import { Input } from "@/shared/ui/input";
import { ScreenError, ScreenLoading } from "@/shared/ui/screen-status";
import { StickyActions } from "@/shared/ui/sticky-actions";
import { ExercisesList } from "./exercises-list";
import { useExercisesScreen } from "./use-exercises-screen";

export function ExercisesScreen() {
  const {
    exercises,
    loading,
    error,
    load,
    query,
    setQuery,
    filtered,
    groups,
    muscleFilterLabel,
  } = useExercisesScreen();
  const searching = query.trim() !== "";

  return (
    <div className="flex flex-col gap-4">
      <AppHeader
        title="Упражнения"
        subtitle={
          muscleFilterLabel
            ? `Зона: ${muscleFilterLabel}`
            : "Что делаешь и какой вес"
        }
        backHref="/workouts"
      />

      <div className="px-4 pb-28">
        {loading ? <ScreenLoading /> : null}

        {!loading && error && exercises.length === 0 ? (
          <ScreenError message={error} onRetry={() => void load()} />
        ) : null}

        {!loading && !error && exercises.length === 0 ? (
          <EmptyNote
            icon={<DumbbellDoodle className="h-5 w-10" />}
            title={EXERCISES_EMPTY}
          />
        ) : null}

        {!loading && exercises.length > 0 ? (
          <div className="animate-rise flex flex-col gap-6">
            <div className="relative">
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Поиск упражнения"
                className={
                  searching
                    ? "h-14 rounded-2xl pr-14 text-base"
                    : "h-14 rounded-2xl text-base"
                }
                inputMode="search"
                enterKeyHint="search"
              />
              {searching ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-lg"
                  className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground"
                  aria-label="Очистить поиск"
                  onClick={() => setQuery("")}
                >
                  <X className="size-5" />
                </Button>
              ) : null}
            </div>
            {error ? (
              <p className="text-center text-base text-destructive">{error}</p>
            ) : null}
            {filtered.length === 0 ? (
              <p className="px-1 text-base text-muted-foreground">
                Ничего не нашлось.
              </p>
            ) : (
              <ExercisesList groups={groups} searching={searching} />
            )}
          </div>
        ) : null}
      </div>

      <StickyActions>
        <Link
          href="/workouts/exercises/new"
          className={cn(buttonVariants(), "h-14 w-full gap-2 text-lg")}
        >
          <Plus className="size-5" aria-hidden />
          Новое упражнение
        </Link>
      </StickyActions>
    </div>
  );
}
