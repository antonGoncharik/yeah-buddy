import {
  resolveSetActuals,
  shouldSkipSetOnComplete,
  validateSessionBeforeComplete,
} from "./session-complete-validate";
import type { CompleteSessionInput } from "./session-schema";
import type { SessionFeel } from "./types/core";
import type { SessionDetail } from "./types/session";

/** A feel chosen while finish is still saving beats the stale reply. */
export function preferLiveFeel(
  live: SessionFeel | null,
  sent: SessionFeel | null,
  returned: SessionFeel | null,
): SessionFeel | null {
  if (live !== sent && returned === sent) {
    return live;
  }
  return returned;
}

/** Keep a finished screen when a slow GET still says planned. */
export function preferLiveCompleted(
  live: SessionDetail | null,
  parsed: SessionDetail,
): SessionDetail {
  if (!live || live.session.id !== parsed.session.id) {
    return parsed;
  }

  if (parsed.session.status === "completed") {
    const feel = preferLiveFeel(live.session.feel, null, parsed.session.feel);
    if (feel === parsed.session.feel) {
      return parsed;
    }
    return { ...parsed, session: { ...parsed.session, feel } };
  }

  if (live.session.status === "completed") {
    const feel = preferLiveFeel(live.session.feel, null, parsed.session.feel);
    return {
      ...live,
      session: { ...live.session, feel },
      raise_offers:
        parsed.raise_offers.length > 0
          ? parsed.raise_offers
          : live.raise_offers,
      beats: parsed.beats ?? live.beats,
      phase: parsed.phase ?? live.phase,
      template: parsed.template ?? live.template,
    };
  }

  return parsed;
}

export function withSetLogged(
  detail: SessionDetail,
  setId: string,
  patch: {
    is_completed: boolean;
    actual_weight?: number | null;
    actual_reps?: number | null;
    actual_seconds?: number | null;
    actual_rir?: number | null;
  },
): SessionDetail {
  return {
    ...detail,
    exercises: detail.exercises.map((item) => ({
      ...item,
      sets: item.sets.map((set) => {
        if (set.id !== setId) {
          return set;
        }
        return {
          ...set,
          is_completed: patch.is_completed,
          logged: true,
          actual_weight:
            patch.actual_weight !== undefined
              ? patch.actual_weight
              : set.actual_weight,
          actual_reps:
            patch.actual_reps !== undefined
              ? patch.actual_reps
              : set.actual_reps,
          actual_seconds:
            patch.actual_seconds !== undefined
              ? patch.actual_seconds
              : set.actual_seconds,
          actual_rir:
            patch.actual_rir !== undefined ? patch.actual_rir : set.actual_rir,
        };
      }),
    })),
  };
}

export function completeSessionLocally(
  detail: SessionDetail,
  input: CompleteSessionInput = {},
  options: { requireTest?: boolean } = {},
): SessionDetail {
  validateSessionBeforeComplete(detail, input, options);

  const overrides = new Map(
    (input.sets ?? []).map((set) => [set.id, set] as const),
  );

  return {
    ...detail,
    session: {
      ...detail.session,
      status: "completed",
      note: input.note !== undefined ? input.note : detail.session.note,
      feel: input.feel !== undefined ? input.feel : detail.session.feel,
    },
    exercises: detail.exercises.map((item) => ({
      ...item,
      sets: item.sets.map((set) => {
        const override = overrides.get(set.id);
        if (shouldSkipSetOnComplete(set, override)) {
          return set;
        }
        const { actual_weight, actual_reps, actual_seconds, actual_rir } =
          resolveSetActuals(set, override);
        return {
          ...set,
          actual_weight,
          actual_reps,
          actual_seconds,
          actual_rir,
          is_completed: true,
          logged: override !== undefined || set.logged,
        };
      }),
    })),
  };
}
