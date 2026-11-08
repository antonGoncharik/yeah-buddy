import { cn, MEAL_CHAT_HINT } from "@/shared/lib/core";

export function MealChatHint({ className }: { className?: string }) {
  return (
    <p className={cn("text-sm leading-snug text-muted-foreground", className)}>
      {MEAL_CHAT_HINT}
    </p>
  );
}
