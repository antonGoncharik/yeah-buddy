import { parsePlateDraft, parseRemaining, toPlateRow } from "@/entities/ai";
import { ApiError, isRecord } from "@/shared/api";
import { AI_TEXT_MEAL_FAILED, readApiError } from "@/shared/lib/core";

export async function requestTextMealDraft(text: string, signal?: AbortSignal) {
  const response = await fetch("/api/ai/text", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
    signal,
  });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      readApiError(data) ?? AI_TEXT_MEAL_FAILED,
      response.status,
      data,
    );
  }

  const parsed = parsePlateDraft(data);
  if (!parsed) {
    throw new Error(AI_TEXT_MEAL_FAILED);
  }

  return {
    items: parsed.items.map(toPlateRow),
    remaining: parseRemaining(isRecord(data) ? data.remaining : null),
  };
}
