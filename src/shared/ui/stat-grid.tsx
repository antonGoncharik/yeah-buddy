import { cn } from "@/shared/lib/core";

export function StatGrid({
  items,
  size = "md",
}: {
  items: Array<{
    label: string;
    value: string;
    detail?: string | null;
    quiet?: boolean;
  }>;
  size?: "md" | "lg";
}) {
  const shown = items.filter((item) => item.value !== "");
  if (shown.length === 0) {
    return null;
  }

  return (
    <dl className="grid grid-cols-2 gap-2">
      {shown.map((item, index) => (
        <div
          key={`${item.label}:${item.value}`}
          className={cn(
            "surface-inset flex flex-col justify-between rounded-2xl px-4 py-3.5",
            shown.length % 2 === 1 &&
              index === shown.length - 1 &&
              "col-span-2",
          )}
        >
          <dt className="text-[11px] font-semibold tracking-[0.04em] text-muted-foreground uppercase">
            {item.label}
          </dt>
          <dd
            className={cn(
              "font-num mt-1.5 font-bold leading-tight",
              size === "lg" ? "text-2xl" : "text-xl",
              item.quiet && "text-lg font-medium text-muted-foreground",
            )}
          >
            {item.value}
          </dd>
          {item.detail ? (
            <p className="mt-1 text-xs leading-snug text-muted-foreground">
              {item.detail}
            </p>
          ) : null}
        </div>
      ))}
    </dl>
  );
}
