"use client";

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
  return (
    <SheetFrame title={options.message} onCancel={onCancel}>
      <Button
        type="button"
        variant={options.destructive ? "destructive" : "default"}
        className="h-14 text-lg"
        onClick={onConfirm}
      >
        {options.confirmLabel ?? "Да"}
      </Button>
      <Button
        type="button"
        variant="ghost"
        className="h-12 text-base"
        onClick={onCancel}
      >
        {options.cancelLabel ?? "Оставить"}
      </Button>
    </SheetFrame>
  );
}
