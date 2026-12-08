"use client";

import { X } from "lucide-react";
import { memo, useEffect, useRef, useState } from "react";
import { parseFoodList } from "@/entities/food";
import type { Food } from "@/entities/nutrition";
import { cachedGet } from "@/shared/api";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

export function RecipePotName({ nameRef }: { nameRef: { current: string } }) {
  const [name, setName] = useState("");

  return (
    <Input
      value={name}
      onChange={(event) => {
        nameRef.current = event.target.value;
        setName(event.target.value);
      }}
      placeholder="Сырники, суп, курица с рисом"
      className="h-12 text-base"
      maxLength={80}
    />
  );
}

export const RecipePotLine = memo(function RecipePotLine({
  foodId,
  name,
  grams,
  onGrams,
  onRemove,
}: {
  foodId: string;
  name: string;
  grams: string;
  onGrams: (foodId: string, grams: string) => void;
  onRemove: (foodId: string) => void;
}) {
  return (
    <div className="flex items-center gap-2 py-2">
      <p className="min-w-0 flex-1 truncate text-[0.9375rem] font-medium">
        {name}
      </p>
      <Input
        inputMode="decimal"
        value={grams}
        aria-label={`Граммы, ${name}`}
        className="h-10 w-22 text-right text-sm font-semibold"
        onChange={(event) => onGrams(foodId, event.target.value)}
      />
      <span className="text-xs text-muted-foreground">г</span>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="rounded-lg text-xs text-muted-foreground"
        onClick={() => onRemove(foodId)}
      >
        Убрать
      </Button>
    </div>
  );
});

export function RecipePotSearch({ onAdd }: { onAdd: (food: Food) => void }) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Food[]>([]);
  const [loadedQuery, setLoadedQuery] = useState("");
  const requestIdRef = useRef(0);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      requestIdRef.current += 1;
      setHits([]);
      setLoadedQuery("");
      return;
    }
    const requestId = ++requestIdRef.current;
    const handle = window.setTimeout(() => {
      void cachedGet(
        `/api/foods?filter=all&q=${encodeURIComponent(trimmed)}`,
        (data) => {
          if (requestId !== requestIdRef.current) {
            return true;
          }
          setHits(parseFoodList(data).slice(0, 8));
          setLoadedQuery(trimmed);
          return true;
        },
      ).catch(() => {
        if (requestId !== requestIdRef.current) {
          return;
        }
        setHits([]);
        setLoadedQuery(trimmed);
      });
    }, 300);
    return () => {
      window.clearTimeout(handle);
    };
  }, [query]);

  const visibleHits = loadedQuery === query.trim() ? hits : [];

  return (
    <>
      <div className="relative">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Ингредиент"
          className={
            query.trim() === "" ? "h-12 text-base" : "h-12 pr-12 text-base"
          }
          inputMode="search"
          enterKeyHint="search"
        />
        {query.trim() !== "" ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
            aria-label="Очистить поиск"
            onClick={() => {
              requestIdRef.current += 1;
              setQuery("");
              setHits([]);
              setLoadedQuery("");
            }}
          >
            <X className="size-5" />
          </Button>
        ) : null}
      </div>
      {visibleHits.length > 0 ? (
        <div className="flex flex-col gap-2">
          {visibleHits.map((food) => (
            <Button
              key={food.id}
              type="button"
              variant="outline"
              className="h-12 justify-start text-base"
              onClick={() => {
                onAdd(food);
                requestIdRef.current += 1;
                setQuery("");
                setHits([]);
                setLoadedQuery("");
              }}
            >
              {food.name}
            </Button>
          ))}
        </div>
      ) : null}
    </>
  );
}
