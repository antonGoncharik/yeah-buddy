import type { TemplateSlot } from "./types/plan";

const PAIR_KEY = "yeah-buddy-pairs:";
const SUPERSET_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function readSessionPairs(sessionId: string): Record<string, string> {
  if (typeof window === "undefined") {
    return {};
  }
  try {
    const raw = sessionStorage.getItem(`${PAIR_KEY}${sessionId}`);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (typeof parsed !== "object" || parsed == null || Array.isArray(parsed)) {
      return {};
    }
    const pairs: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === "string") {
        pairs[key] = value;
      }
    }
    return pairs;
  } catch {
    return {};
  }
}

export function hasStoredSessionPairs(sessionId: string): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  try {
    return sessionStorage.getItem(`${PAIR_KEY}${sessionId}`) != null;
  } catch {
    return false;
  }
}

export function writeSessionPairs(
  sessionId: string,
  pairs: Record<string, string>,
) {
  if (typeof window === "undefined") {
    return;
  }
  sessionStorage.setItem(`${PAIR_KEY}${sessionId}`, JSON.stringify(pairs));
}

export function pairWith(
  pairs: Readonly<Record<string, string>>,
  leftId: string,
  rightId: string,
): Record<string, string> {
  const next = forgetPair(pairs, leftId);
  const cleared = forgetPair(next, rightId);
  return { ...cleared, [leftId]: rightId, [rightId]: leftId };
}

/** Build symmetric pair map from persisted superset_group numbers on session exercises. */
export function pairsFromSupersetGroups(
  exercises: readonly { id: string; superset_group?: number | null }[],
): Record<string, string> {
  const byGroup = new Map<number, string[]>();
  for (const item of exercises) {
    const group = item.superset_group;
    if (group != null && group > 0) {
      const list = byGroup.get(group) ?? [];
      list.push(item.id);
      byGroup.set(group, list);
    }
  }
  let pairs: Record<string, string> = {};
  for (const ids of byGroup.values()) {
    if (ids.length >= 2) {
      pairs = pairWith(pairs, ids[0], ids[1]);
    }
  }
  return pairs;
}

/** Assign A1/A2, B1/B2, C1/C2 badges in list order for active pairs. */
export function supersetBadges(
  exercises: readonly { id: string }[],
  pairs: Readonly<Record<string, string>>,
): Record<string, string> {
  const badges: Record<string, string> = {};
  let groupIndex = 0;

  for (const item of exercises) {
    if (badges[item.id]) {
      continue;
    }
    const partnerId = pairs[item.id];
    if (!partnerId || partnerId === item.id) {
      continue;
    }
    const partnerExists = exercises.some((row) => row.id === partnerId);
    if (!partnerExists) {
      continue;
    }
    const letter = SUPERSET_LETTERS[groupIndex % SUPERSET_LETTERS.length];
    badges[item.id] = `${letter}1`;
    badges[partnerId] = `${letter}2`;
    groupIndex += 1;
  }

  return badges;
}

/** Clean orphan single-member superset_group values and renumber cleanly 1..N. */
export function sanitizeTemplateSlotSupersets(
  slots: readonly TemplateSlot[],
): TemplateSlot[] {
  const counts = new Map<number, number>();
  for (const slot of slots) {
    const group = slot.superset_group;
    if (group != null && group > 0) {
      counts.set(group, (counts.get(group) ?? 0) + 1);
    }
  }

  const remap = new Map<number, number>();
  let nextGroup = 1;
  return slots.map((slot) => {
    const group = slot.superset_group;
    if (group == null || (counts.get(group) ?? 0) < 2) {
      return { ...slot, superset_group: null };
    }
    let mapped = remap.get(group);
    if (!mapped) {
      mapped = nextGroup;
      nextGroup += 1;
      remap.set(group, mapped);
    }
    return { ...slot, superset_group: mapped };
  });
}

/** Toggle superset pairing between slot at exerciseId and its immediate next slot (or existing partner). */
export function toggleTemplateSlotSuperset(
  slots: readonly TemplateSlot[],
  exerciseId: string,
): TemplateSlot[] {
  const index = slots.findIndex((item) => item.exercise_id === exerciseId);
  if (index < 0) {
    return [...slots];
  }
  const target = slots[index];
  if (target.superset_group != null && target.superset_group > 0) {
    const dropGroup = target.superset_group;
    return sanitizeTemplateSlotSupersets(
      slots.map((slot) =>
        slot.superset_group === dropGroup
          ? { ...slot, superset_group: null }
          : slot,
      ),
    );
  }

  const neighbour = slots[index + 1];
  if (!neighbour) {
    return [...slots];
  }
  const maxGroup = slots.reduce(
    (max, slot) => Math.max(max, slot.superset_group ?? 0),
    0,
  );
  const freshGroup = maxGroup + 1;
  return sanitizeTemplateSlotSupersets(
    slots.map((slot, idx) =>
      idx === index || idx === index + 1
        ? { ...slot, superset_group: freshGroup }
        : slot,
    ),
  );
}

/** Drop pairs whose exercise ids are no longer in the session. */
export function pruneSessionPairs(
  pairs: Readonly<Record<string, string>>,
  exerciseIds: ReadonlySet<string>,
): Record<string, string> {
  const next: Record<string, string> = {};
  for (const [left, right] of Object.entries(pairs)) {
    if (!exerciseIds.has(left) || !exerciseIds.has(right)) {
      continue;
    }
    if (next[left] || next[right]) {
      continue;
    }
    next[left] = right;
    next[right] = left;
  }
  return next;
}

export function forgetPair(
  pairs: Readonly<Record<string, string>>,
  id: string,
): Record<string, string> {
  const partner = pairs[id];
  const next = { ...pairs };
  delete next[id];
  if (partner) {
    delete next[partner];
  }
  return next;
}

export function nextFocusSetId(
  exercises: readonly {
    id: string;
    sets: readonly { id: string; set_type: string; is_completed: boolean }[];
  }[],
  exerciseId: string,
  loggedSetId: string,
  partnerId: string | null,
): string | null {
  const own = exercises.find((item) => item.id === exerciseId) ?? null;
  const partner = partnerId
    ? (exercises.find((item) => item.id === partnerId) ?? null)
    : null;
  if (partner) {
    const across = firstOpen(partner, loggedSetId);
    if (across) {
      return across;
    }
  }
  return own ? firstOpen(own, loggedSetId) : null;
}

/**
 * In a superset (A1 + A2), finishing A1 moves directly to A2 without starting full rest;
 * full rest starts after A2 (the second exercise in order) or if A2 has no open sets left.
 */
export function shouldStartRestAfterSet(
  exercises: readonly {
    id: string;
    sets: readonly { id: string; set_type: string; is_completed: boolean }[];
  }[],
  exerciseId: string,
  loggedSetId: string,
  partnerId: string | null,
): boolean {
  if (!partnerId) {
    return true;
  }
  const ownIndex = exercises.findIndex((item) => item.id === exerciseId);
  const partnerIndex = exercises.findIndex((item) => item.id === partnerId);
  if (ownIndex < 0 || partnerIndex < 0) {
    return true;
  }
  if (ownIndex < partnerIndex) {
    const partner = exercises[partnerIndex];
    if (partner && firstOpen(partner, loggedSetId) != null) {
      return false;
    }
  }
  return true;
}

function firstOpen(
  exercise: {
    sets: readonly { id: string; set_type: string; is_completed: boolean }[];
  },
  skipId: string,
): string | null {
  const open = exercise.sets.find(
    (set) => set.set_type === "work" && !set.is_completed && set.id !== skipId,
  );
  return open?.id ?? null;
}
