"use client";

import Link from "next/link";
import type { ExerciseWithMax } from "@/entities/workout";
import { exerciseShortLabel } from "@/entities/workout";
import { Input } from "@/shared/ui/input";
import { SheetFrame } from "@/shared/ui/sheet-frame";

export function SessionAddExerciseSheet({
  query,
  onQueryChange,
  loading,
  error,
  exercises,
  rows,
  addingId,
  onCancel,
  onPick,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  loading: boolean;
  error: string | null;
  exercises: ExerciseWithMax[];
  rows: ExerciseWithMax[];
  addingId: string | null;
  onCancel: () => void;
  onPick: (id: string) => void;
}) {
  const needle = query.trim();

  return (
    <SheetFrame
      title="Добавить упражнение"
      headerAction={
        <Link
          href="/workouts/exercises"
          className="inline-flex h-7 items-center rounded-lg bg-muted/65 px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          Новое упражнение
        </Link>
      }
      onCancel={onCancel}
    >
      <Input
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder="Название"
        className="h-10 shrink-0 text-base"
        autoComplete="off"
        enterKeyHint="search"
      />
      {loading ? (
        <p className="py-1 text-sm text-muted-foreground">Загружаю…</p>
      ) : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {!loading && !error && rows.length === 0 ? (
        <p className="py-1 text-sm text-muted-foreground">
          {exercises.length === 0
            ? "Пока нет упражнений."
            : needle
              ? "Ничего не нашлось."
              : "Все упражнения уже в тренировке."}
        </p>
      ) : null}
      {rows.length > 0 ? (
        <div className="flex min-h-0 shrink flex-col overflow-y-auto overscroll-contain">
          {rows.map((exercise) => (
            <button
              key={exercise.id}
              type="button"
              className="min-h-10 shrink-0 rounded-lg px-1 text-left text-base font-medium transition-colors hover:bg-muted/60 disabled:opacity-50"
              disabled={addingId != null}
              onClick={() => onPick(exercise.id)}
            >
              {addingId === exercise.id
                ? "Добавляю…"
                : exerciseShortLabel(exercise.short_name, exercise.name)}
              {exercise.is_active ? null : (
                <span className="ml-2 text-sm font-normal text-muted-foreground">
                  не делаю
                </span>
              )}
            </button>
          ))}
        </div>
      ) : null}
    </SheetFrame>
  );
}
