import { cn } from "@/shared/lib/core";

export function TextBone({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  return (
    <span className={cn("relative inline-block max-w-full", className)}>
      <span className="invisible">{text}</span>
      <span className="absolute inset-x-0 top-[0.14em] bottom-[0.1em] animate-pulse rounded-[0.25em] bg-foreground/12" />
    </span>
  );
}

export function IconBone({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block shrink-0 animate-pulse rounded-md bg-foreground/12",
        className,
      )}
    />
  );
}

export function NavRowSkeleton({
  title,
  hint,
}: {
  title: string;
  hint?: string;
}) {
  return (
    <div className="flex w-full items-center gap-3 py-3">
      <IconBone className="size-9 rounded-xl" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base font-semibold">
          <TextBone text={title} />
        </span>
        {hint ? (
          <span className="mt-0.5 block text-xs leading-snug">
            <TextBone text={hint} />
          </span>
        ) : null}
      </span>
      <IconBone className="size-4.5" />
    </div>
  );
}

export function SwitchRowSkeleton({
  label,
  hint,
}: {
  label: string;
  hint: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-base font-medium">
          <TextBone text={label} />
        </p>
        <p className="text-sm">
          <TextBone text={hint} />
        </p>
      </div>
      <span
        className="relative h-6 w-10 shrink-0 rounded-full bg-foreground/20"
        aria-hidden
      >
        <span className="absolute top-0.5 left-0.5 size-5 rounded-full bg-background" />
      </span>
    </div>
  );
}
