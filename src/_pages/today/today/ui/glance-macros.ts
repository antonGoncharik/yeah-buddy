import { type MacroMetric, macroInGoal } from "@/entities/nutrition";

export type GlanceMacroMark = {
  metric: MacroMetric;
  letter: "Б" | "Ж" | "У";
  /** Target is set, so this arc belongs on the glance. */
  active: boolean;
  /** Inside the macro-hit band. Protein has no upper penalty. */
  closed: boolean;
  /** Fill of the arc, capped at the target. */
  ratio: number;
};

export function glanceMacroMarks(input: {
  protein: number;
  fat: number;
  carbs: number;
  targetProtein: number;
  targetFat: number;
  targetCarbs: number;
}): GlanceMacroMark[] {
  return [
    mark("protein", "Б", input.protein, input.targetProtein),
    mark("fat", "Ж", input.fat, input.targetFat),
    mark("carbs", "У", input.carbs, input.targetCarbs),
  ];
}

function mark(
  metric: MacroMetric,
  letter: GlanceMacroMark["letter"],
  fact: number,
  target: number,
): GlanceMacroMark {
  const active = target > 0;
  return {
    metric,
    letter,
    active,
    closed: active && macroInGoal(fact, target, metric),
    ratio: active ? Math.min(Math.max(fact / target, 0), 1) : 0,
  };
}
