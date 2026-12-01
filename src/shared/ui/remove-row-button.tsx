import { X } from "lucide-react";

import { Button } from "@/shared/ui/button";

export function RemoveRowButton({
  label = "Убрать",
  disabled,
  onClick,
}: {
  label?: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-lg"
      className="size-10 text-muted-foreground/65 hover:bg-destructive/10 hover:text-destructive"
      disabled={disabled}
      aria-label={label}
      onClick={onClick}
    >
      <X className="size-4" />
    </Button>
  );
}
