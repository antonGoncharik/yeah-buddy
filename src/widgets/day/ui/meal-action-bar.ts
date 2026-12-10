/** Touch targets for meal logging actions (today card, add-food picker, etc.).
 * Segments use min-height and stretch instead of a fixed h-12. Compact density
 * rewrites h-12 to 38px, while a real button keeps a 44px minimum, so a locked
 * height sticks to the top of the row and the icon leaves the center.
 */

export const mealActionBarClass = "flex items-stretch gap-2";

export const mealActionIconSegmentClass =
  "inline-grid h-auto min-h-11 w-11 shrink-0 place-items-center self-stretch rounded-xl border border-transparent bg-muted/35 p-0 leading-none text-muted-foreground transition-[background-color,color,transform,border-color] duration-200 ease-[var(--ease-out-soft)] hover:bg-muted/70 hover:text-foreground active:scale-[0.97] [&_svg]:block [&_svg]:size-4 [&_svg]:shrink-0";

export const mealActionPrimarySegmentClass =
  "inline-flex h-auto min-h-11 min-w-0 flex-1 items-center justify-center gap-2 self-stretch rounded-xl border border-transparent bg-muted/45 px-3 text-[0.9375rem] leading-none font-medium whitespace-nowrap transition-[background-color,color,transform,border-color] duration-200 ease-[var(--ease-out-soft)] active:scale-[0.98] [&_svg]:block [&_svg]:size-4 [&_svg]:shrink-0";

export const mealActionButtonClass =
  "h-11 min-h-11 items-center justify-center gap-2 text-[0.9375rem] leading-none [&_svg]:block [&_svg]:size-4 [&_svg]:shrink-0";

export const mealActionFullButtonClass = `${mealActionButtonClass} w-full rounded-xl`;
