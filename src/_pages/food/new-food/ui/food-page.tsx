"use client";

import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { readFoodPayload } from "@/entities/food";
import type { Food } from "@/entities/nutrition";
import { LOAD_FAILED } from "@/shared/lib/core";
import { Button } from "@/shared/ui/button";
import { ScreenLoading } from "@/shared/ui/screen-status";
import { FoodFormShell } from "@/widgets/foods";
import { FoodForm } from "./food-form";
import { NewFoodScreen } from "./new-food-screen";

export function FoodPage() {
  const params = useParams<{ id: string }>();
  if (params.id === "new") {
    return (
      <Suspense fallback={<ScreenLoading />}>
        <NewFoodScreen />
      </Suspense>
    );
  }

  return <EditFoodPage id={params.id} />;
}

function EditFoodPage({ id }: { id: string }) {
  const [reloadToken, setReloadToken] = useState(0);
  const [food, setFood] = useState<Food | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      void reloadToken;
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`/api/foods/${id}`);
        if (cancelled) {
          return;
        }

        if (response.status === 404) {
          setError("Продукт не найден.");
          setFood(null);
          return;
        }

        if (!response.ok) {
          throw new Error("load failed");
        }

        const data: unknown = await response.json();
        setFood(readFood(data));
      } catch {
        if (!cancelled) {
          setError(LOAD_FAILED);
          setFood(null);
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

  return (
    <FoodFormShell title="Продукт" backHref="/foods">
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
      {!loading && food ? <FoodForm food={food} /> : null}
    </FoodFormShell>
  );
}

function readFood(data: unknown): Food | null {
  return readFoodPayload(data);
}
