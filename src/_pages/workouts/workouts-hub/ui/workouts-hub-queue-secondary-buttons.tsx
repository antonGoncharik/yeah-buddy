"use client";

import type { HubQueueSecondaryAction } from "@/entities/workout";
import { Button } from "@/shared/ui/button";

export function WorkoutsHubQueueSecondaryButtons({
  actions,
  busy,
}: {
  actions: HubQueueSecondaryAction[];
  busy: boolean;
}) {
  if (actions.length === 0) {
    return null;
  }

  return (
    <div
      className={
        actions.length === 2
          ? "-mb-1 grid grid-cols-2 gap-2"
          : "-mb-1 flex min-w-0 flex-col gap-2"
      }
    >
      {actions.map((item) => (
        <Button
          key={item.key}
          type="button"
          variant="ghost"
          className="h-auto min-h-11 w-full max-w-full whitespace-normal px-3 py-2.5 text-base leading-snug text-muted-foreground"
          disabled={busy}
          onClick={item.onClick}
        >
          {item.label}
        </Button>
      ))}
    </div>
  );
}
