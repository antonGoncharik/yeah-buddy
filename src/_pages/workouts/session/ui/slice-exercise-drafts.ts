import type { SetDraft } from "@/entities/workout";

type DraftSlice = {
  refs: readonly (SetDraft | undefined)[];
  value: Record<string, SetDraft>;
};

export type ExerciseDraftCache = Map<string, DraftSlice>;

/** Keep a stable drafts object for an exercise whose own sets did not change. */
export function sliceExerciseDrafts(
  cache: ExerciseDraftCache,
  exerciseId: string,
  sets: readonly { id: string }[],
  drafts: Record<string, SetDraft>,
): Record<string, SetDraft> {
  const refs = sets.map((set) => drafts[set.id]);
  const previous = cache.get(exerciseId);
  if (previous && sameRefs(previous.refs, refs)) {
    return previous.value;
  }

  const value: Record<string, SetDraft> = {};
  for (let index = 0; index < sets.length; index++) {
    const draft = refs[index];
    const set = sets[index];
    if (draft && set) {
      value[set.id] = draft;
    }
  }
  cache.set(exerciseId, { refs, value });
  return value;
}

function sameRefs(
  left: readonly (SetDraft | undefined)[],
  right: readonly (SetDraft | undefined)[],
): boolean {
  if (left.length !== right.length) {
    return false;
  }
  for (let index = 0; index < left.length; index++) {
    if (left[index] !== right[index]) {
      return false;
    }
  }
  return true;
}
