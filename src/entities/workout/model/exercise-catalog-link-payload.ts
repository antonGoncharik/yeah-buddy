import { isRecord } from "@/shared/api";
import { parseExerciseWithMax } from "./map-exercise";
import type { ExerciseWithMax } from "./types/core";

export function readExerciseWithMaxFromApi(
  data: unknown,
): ExerciseWithMax | null {
  return parseExerciseWithMax(isRecord(data) ? data.exercise : null);
}
