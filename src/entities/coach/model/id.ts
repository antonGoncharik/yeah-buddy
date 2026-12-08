import { isUuid } from "@/shared/lib/core";

export function isCoachGrantId(value: string): boolean {
  return isUuid(value);
}
