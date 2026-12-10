"use client";

import type {
  DraggableAttributes,
  DraggableSyntheticListeners,
} from "@dnd-kit/core";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { createContext, type ReactNode, useContext } from "react";

import { cn } from "@/shared/lib/core";

type SortableHandleApi = {
  index: number;
  disabled: boolean;
  attributes?: DraggableAttributes;
  listeners?: DraggableSyntheticListeners;
};

const SortableHandleContext = createContext<SortableHandleApi | null>(null);

/** Grip and index on the title line, so the card body keeps the full width. */
export function SortableIndex() {
  const handle = useContext(SortableHandleContext);
  if (!handle) {
    return null;
  }
  if (handle.disabled) {
    return (
      <span className="inline-flex shrink-0">
        <HandleFace index={handle.index} />
      </span>
    );
  }
  return (
    <button
      type="button"
      className="inline-flex shrink-0 cursor-grab touch-none items-center active:cursor-grabbing"
      aria-label={`Перетащить, ${handle.index + 1}`}
      {...handle.attributes}
      {...handle.listeners}
    >
      <HandleFace index={handle.index} />
    </button>
  );
}

export function SortableRow({
  id,
  disabled,
  showHandle,
  index,
  variant,
  after,
  inlineHandle = false,
  children,
}: {
  id: string;
  disabled: boolean;
  showHandle: boolean;
  index: number;
  variant: "rows" | "cards";
  after?: ReactNode;
  /** Index sits in the row title. The body is not indented by a side column. */
  inlineHandle?: boolean;
  children: ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(
          transform ? { ...transform, x: 0 } : null,
        ),
        transition,
      }}
      className={cn(
        "flex flex-col",
        variant === "rows" && "border-b border-border/35 last:border-b-0",
        isDragging && "z-10 opacity-35",
      )}
    >
      <SortableHandleContext.Provider
        value={
          inlineHandle && showHandle
            ? { index, disabled, attributes, listeners }
            : null
        }
      >
        <div
          className={cn(
            "flex min-w-0 items-start gap-1",
            variant === "rows" && !inlineHandle && "px-1 py-1",
            inlineHandle && "px-1 py-1",
          )}
        >
          {showHandle && !inlineHandle ? (
            disabled ? (
              <HandleSlot index={index} variant={variant} />
            ) : (
              <button
                type="button"
                className={cn(
                  "flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-xl active:cursor-grabbing",
                  variant === "cards" && "mt-1",
                )}
                aria-label={`Перетащить, ${index + 1}`}
                {...attributes}
                {...listeners}
              >
                <HandleFace index={index} />
              </button>
            )
          ) : null}
          <div
            className={cn(
              "min-w-0 flex-1",
              variant === "rows" && !inlineHandle && "flex items-center",
              "[&>*]:w-full [&>*]:max-w-full [&>*]:min-w-0",
            )}
          >
            {children}
          </div>
        </div>
      </SortableHandleContext.Provider>
      {after}
    </div>
  );
}

export function SortableOverlayCard({
  index,
  variant,
  inlineHandle = false,
  children,
}: {
  index: number;
  variant: "rows" | "cards";
  inlineHandle?: boolean;
  children: ReactNode;
}) {
  return (
    <SortableHandleContext.Provider
      value={inlineHandle ? { index, disabled: true } : null}
    >
      <div
        className={cn(
          "flex min-w-0 scale-[1.015] items-start gap-1 rounded-2xl bg-card/96 shadow-xl ring-1 ring-primary/25 backdrop-blur-md",
          variant === "rows" && "px-1.5 py-1.5",
        )}
      >
        {inlineHandle ? null : <HandleSlot index={index} variant={variant} />}
        <div
          className={cn(
            "min-w-0 flex-1",
            variant === "rows" && !inlineHandle && "flex items-center",
            "[&>*]:w-full [&>*]:max-w-full [&>*]:min-w-0",
          )}
        >
          {children}
        </div>
      </div>
    </SortableHandleContext.Provider>
  );
}

function HandleSlot({
  index,
  variant,
}: {
  index: number;
  variant: "rows" | "cards";
}) {
  return (
    <span
      className={cn(
        "flex size-11 shrink-0 items-center justify-center",
        variant === "cards" && "mt-1",
      )}
    >
      <HandleFace index={index} />
    </span>
  );
}

function HandleFace({ index }: { index: number }) {
  return (
    <span className="flex h-7 items-center gap-0.5 rounded-full bg-muted/85 pl-1 pr-2 ring-1 ring-inset ring-foreground/[0.05]">
      <GripVertical className="size-3.5 text-muted-foreground" aria-hidden />
      <span className="font-num text-xs font-bold">{index + 1}</span>
    </span>
  );
}
