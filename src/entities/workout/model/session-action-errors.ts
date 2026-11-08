import { LOAD_FAILED } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";

export function sessionLoadErrorMessage(caught: unknown): string {
  return caught instanceof Error ? caught.message : LOAD_FAILED;
}

export function sessionFailAction(
  setError: (message: string) => void,
  caught: unknown,
): void {
  haptic("error");
  setError(sessionLoadErrorMessage(caught));
}
