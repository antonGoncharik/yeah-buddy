"use client";

import { useState } from "react";
import { Button } from "@/shared/ui/button";
import type { PromptOptions } from "@/shared/ui/confirm-types";
import { Input } from "@/shared/ui/input";
import { SheetFrame } from "@/shared/ui/sheet-frame";

export function PromptSheet({
  options,
  onConfirm,
  onCancel,
}: {
  options: PromptOptions;
  onConfirm: (value: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(options.defaultValue ?? "");
  const trimmed = value.trim();

  return (
    <SheetFrame title={options.message} autoFocusField onCancel={onCancel}>
      <Input
        autoFocus
        value={value}
        placeholder={options.placeholder}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && trimmed !== "") {
            event.preventDefault();
            onConfirm(trimmed);
          }
        }}
        className="h-11 text-base"
      />
      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant="outline"
          className="h-10 text-sm"
          onClick={onCancel}
        >
          {options.cancelLabel ?? "Отмена"}
        </Button>
        <Button
          type="button"
          className="h-10 text-sm"
          disabled={trimmed === ""}
          onClick={() => onConfirm(trimmed)}
        >
          {options.confirmLabel ?? "Сохранить"}
        </Button>
      </div>
    </SheetFrame>
  );
}
