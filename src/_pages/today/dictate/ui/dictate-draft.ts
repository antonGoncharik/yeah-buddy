import { parsePlateDraft, parseRemaining, toPlateRow } from "@/entities/ai";
import { ApiError, isRecord } from "@/shared/api";
import { AI_DICTATE_FAILED, readApiError } from "@/shared/lib/core";

export async function requestDictateDraft(blob: Blob, signal?: AbortSignal) {
  const body = new FormData();
  body.append("audio", blob, "speech.wav");
  const response = await fetch("/api/ai/dictate", {
    method: "POST",
    body,
    signal,
  });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      readApiError(data) ?? AI_DICTATE_FAILED,
      response.status,
      data,
    );
  }

  const parsed = parsePlateDraft(data);
  if (!parsed) {
    throw new Error(AI_DICTATE_FAILED);
  }

  return {
    items: parsed.items.map(toPlateRow),
    remaining: parseRemaining(isRecord(data) ? data.remaining : null),
  };
}
