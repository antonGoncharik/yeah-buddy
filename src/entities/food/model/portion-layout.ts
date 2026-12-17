export interface PortionGramSlot {
  grams: number;
  frequent: boolean;
}

export interface PortionLayoutChip {
  grams: number;
  label: string;
}

function sameGrams(left: number, right: number | null | undefined): boolean {
  if (right == null || !Number.isFinite(right)) {
    return false;
  }
  return Math.round(left * 10) === Math.round(right * 10);
}

export function isUsualPortionLabel(label: string): boolean {
  return label.startsWith("Как обычно");
}

/**
 * Keeps frequent-gram order and lifts «Как обычно» out of the history row.
 * The labeled chip is omitted when it repeats the product's standard portion.
 */
export function layoutPortionGramSlots(input: {
  options: readonly PortionGramSlot[];
  history: readonly PortionLayoutChip[];
  defaultPortionG?: number | null;
}): {
  history: PortionLayoutChip[];
  slots: PortionGramSlot[];
  usual: PortionLayoutChip | null;
} {
  const usual =
    input.history.find((chip) => isUsualPortionLabel(chip.label)) ?? null;
  const history = input.history.filter(
    (chip) => !isUsualPortionLabel(chip.label),
  );
  const slots = input.options.map((option) => ({
    grams: option.grams,
    frequent: option.frequent,
  }));
  if (!usual || sameGrams(usual.grams, input.defaultPortionG)) {
    return { history, slots, usual: null };
  }
  return { history, slots, usual };
}
