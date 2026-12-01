import { Button } from "@/shared/ui/button";

export function TemplateReview({
  lines,
  fitLabel,
  disabled,
  pending,
  onFit,
}: {
  lines: string[];
  fitLabel: string | null;
  disabled: boolean;
  pending: boolean;
  onFit: () => void;
}) {
  if (lines.length === 0 && fitLabel == null) {
    return null;
  }

  return (
    <div className="card-surface flex flex-col gap-3 px-4 py-3.5">
      {lines.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {lines.map((line) => (
            <li
              key={line}
              className="flex items-start gap-2.5 text-sm leading-snug text-foreground"
            >
              <span
                aria-hidden
                className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary"
              />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {fitLabel ? (
        <Button
          type="button"
          variant="secondary"
          className="h-11 w-full text-base"
          disabled={disabled}
          onClick={onFit}
        >
          {pending ? "Подгоняю…" : fitLabel}
        </Button>
      ) : null}
    </div>
  );
}
