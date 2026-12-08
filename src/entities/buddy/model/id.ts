import { isUuid } from "@/shared/lib/core";

export function isBuddyGrantId(value: string): boolean {
  return isUuid(value);
}
