import { formatKcal } from "@/entities/nutrition";

/** Sticky «Готово» after one or more quick portions. */
export function addedMealDoneLabel(count: number, kcal: number): string {
  const n = Math.max(0, Math.round(count));
  const energy = formatKcal(Math.max(0, kcal));
  const verb = n % 10 === 1 && n % 100 !== 11 ? "добавлен" : "добавлено";
  return `Готово · ${verb} ${n} (+${energy} ккал)`;
}
