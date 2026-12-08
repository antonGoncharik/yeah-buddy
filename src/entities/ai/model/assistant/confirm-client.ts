import { ApiError } from "@/shared/api";
import { readApiError } from "@/shared/lib/core";
import type { AssistantAction } from "./actions-public";
import { ASSISTANT_ACTION_FAILED } from "./copy";

export async function confirmAssistantAction(
  payload: AssistantAction,
): Promise<{ message: string }> {
  const response = await fetch("/api/ai/assistant/actions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    cache: "no-store",
  });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      readApiError(data) ?? ASSISTANT_ACTION_FAILED,
      response.status,
      data,
    );
  }
  if (
    !data ||
    typeof data !== "object" ||
    !("message" in data) ||
    typeof data.message !== "string" ||
    data.message.trim().length === 0
  ) {
    throw new Error(ASSISTANT_ACTION_FAILED);
  }
  return { message: data.message };
}
