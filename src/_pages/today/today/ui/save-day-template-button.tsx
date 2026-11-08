"use client";

import { saveDayTemplateLabel } from "@/shared/lib/core";
import { Button } from "@/shared/ui/button";

export function SaveDayTemplateButton({
  isTrainingDay,
  busy,
  onSave,
}: {
  isTrainingDay: boolean;
  busy: boolean;
  onSave: () => void;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      className="h-10 w-full text-sm text-muted-foreground"
      disabled={busy}
      onClick={onSave}
    >
      {busy ? "Сохраняю…" : saveDayTemplateLabel(isTrainingDay)}
    </Button>
  );
}
