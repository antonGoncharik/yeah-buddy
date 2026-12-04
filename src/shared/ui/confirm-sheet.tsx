"use client";

import { cn } from "@/shared/lib/core";
import { Button } from "@/shared/ui/button";
import type { ConfirmOptions } from "@/shared/ui/confirm-types";
import { SheetFrame } from "@/shared/ui/sheet-frame";

export function ConfirmSheet({
  options,
  onConfirm,
  onCancel,
}: {
  options: ConfirmOptions;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const confirmLabel = options.confirmLabel ?? "Да";
  const cancelLabel = options.cancelLabel ?? "Оставить";
  const stacked = Math.max(confirmLabel.length, cancelLabel.length) > 15;

  return (
    <SheetFrame title={options.message} onCancel={onCancel}>
      <div
        className={cn("grid gap-2", stacked ? "grid-cols-1" : "grid-cols-2")}
      >
        <Button
          type="button"
          variant="outline"
          className={cn("h-11 text-base", stacked && "order-2")}
          onClick={onCancel}
        >
          {cancelLabel}
        </Button>
        <Button
          type="button"
          variant={options.destructive ? "destructive" : "default"}
          className={cn("h-11 text-base", stacked && "order-1")}
          onClick={onConfirm}
        >
          {confirmLabel}
        </Button>
      </div>
    </SheetFrame>
  );
}
