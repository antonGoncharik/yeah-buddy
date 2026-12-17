import { formatGrams, formatKcal } from "@/entities/nutrition";

/** Sticky «Готово» after one or more quick portions. */
export function addedMealDoneLabel(count: number, kcal: number): string {
  const n = Math.max(0, Math.round(count));
  const energy = formatKcal(Math.max(0, kcal));
  const verb = n % 10 === 1 && n % 100 !== 11 ? "добавлен" : "добавлено";
  return `Готово · ${verb} ${n} (+${energy} ккал)`;
}

/** Short bottom line after a meal write. One name keeps grams. */
export function mealAddedLine(
  names: readonly string[],
  grams?: number | null,
): string {
  const clean = names.map((name) => name.trim()).filter((name) => name !== "");
  if (clean.length === 0) {
    return "Добавлено";
  }
  const first = clean[0] ?? "Добавлено";
  if (clean.length === 1) {
    if (grams != null && grams > 0) {
      return `${first} · ${formatGrams(grams)} г`;
    }
    return first;
  }
  return `${first} и ещё ${clean.length - 1}`;
}
