"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { ExerciseWithMax } from "@/entities/workout";
import { exerciseShortLabel, parseExerciseWithMax } from "@/entities/workout";
import { isRecord } from "@/shared/api";
import { LOAD_FAILED } from "@/shared/lib/core";
import { AppHeader } from "@/shared/ui/app-header";
import { Button } from "@/shared/ui/button";
import { ScreenLoading } from "@/shared/ui/screen-status";
import { ExerciseForm } from "./exercise-form";

export function ExercisePage() {
  const params = useParams<{ id: string }>();
  if (params.id === "new") {
    return <NewExercisePage />;
  }

  return <EditExercisePage id={params.id} />;
}

function NewExercisePage() {
  const search = useSearchParams();
  const initialName = search.get("name") ?? undefined;
  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-0 z-20 -mt-[var(--app-safe-top)] bg-background pt-[var(--app-safe-top)]">
        <AppHeader
          title="Новое упражнение"
          subtitle="Название и веса — что знаешь сейчас"
          backHref="/workouts/exercises"
        />
      </div>
      <div className="px-4 pb-4">
        <ExerciseForm initialName={initialName} />
      </div>
    </div>
  );
}

function EditExercisePage({ id }: { id: string }) {
  const [reloadToken, setReloadToken] = useState(0);
  const [exercise, setExercise] = useState<ExerciseWithMax | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      void reloadToken;
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`/api/exercises/${id}`);
        if (cancelled) {
          return;
        }

        if (response.status === 404) {
          setError("Упражнение не найдено.");
          setExercise(null);
          return;
        }

        if (!response.ok) {
          throw new Error("load failed");
        }

        const data: unknown = await response.json();
        setExercise(readExercise(data));
      } catch {
        if (!cancelled) {
          setError(LOAD_FAILED);
          setExercise(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [id, reloadToken]);

  const title = exercise
    ? exerciseShortLabel(exercise.short_name, exercise.name)
    : "Упражнение";

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-0 z-20 -mt-[var(--app-safe-top)] bg-background pt-[var(--app-safe-top)]">
        <AppHeader
          title={title}
          subtitle={exercise ? "Техника, веса, название" : undefined}
          backHref="/workouts/exercises"
        />
      </div>
      <div className="px-4 pb-4">
        {loading ? <ScreenLoading /> : null}
        {!loading && error ? (
          <div className="flex flex-col items-center gap-3 py-10">
            <p className="text-center font-medium">{error}</p>
            <Button
              className="h-12 min-w-40 text-base"
              onClick={() => setReloadToken((value) => value + 1)}
            >
              Повторить
            </Button>
          </div>
        ) : null}
        {!loading && exercise ? <ExerciseForm exercise={exercise} /> : null}
      </div>
    </div>
  );
}

function readExercise(data: unknown): ExerciseWithMax | null {
  return parseExerciseWithMax(isRecord(data) ? data.exercise : null);
}
