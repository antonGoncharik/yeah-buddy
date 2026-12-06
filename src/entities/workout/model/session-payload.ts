import { isIsoDate } from "@/entities/day/@x/workout";
import { isRecord, mapRecordList } from "@/shared/api";
import { toSessionFeel } from "./map-enums";
import {
  mapExercise,
  mapSessionExercise,
  mapWorkoutSet,
  parseWorkoutPhase,
  parseWorkoutSession,
  parseWorkoutTemplate,
} from "./map-rows";
import { toNullableNumber, toNumber } from "./numbers";
import type { SessionTrackInfo } from "./types/plan";
import type {
  SessionBeats,
  SessionDetail,
  SessionExerciseDetail,
  SessionMaxRaiseOffer,
  SessionPreviousWork,
} from "./types/session";

export function readSessionDetail(data: unknown): SessionDetail | null {
  if (!isRecord(data)) {
    return null;
  }

  const session = parseWorkoutSession(data.session);
  if (!session) {
    return null;
  }

  return {
    session,
    template: parseWorkoutTemplate(data.template),
    phase: parseWorkoutPhase(data.phase),
    exercises: mapRecordList(data.exercises, parseSessionExerciseDetail),
    missing_maxes: mapRecordList(data.missing_maxes, (row) =>
      typeof row.id === "string" ? mapExercise(row) : null,
    ),
    missing_tracks: mapRecordList(data.missing_tracks, (row) =>
      typeof row.id === "string" ? mapExercise(row) : null,
    ),
    tracks: mapRecordList(data.tracks, parseTrackInfo),
    raise_offers: mapRecordList(data.raise_offers, parseRaiseOffer),
    beats: parseBeats(data.beats),
  };
}

function parseTrackInfo(row: Record<string, unknown>): SessionTrackInfo | null {
  if (typeof row.exercise_id !== "string" || typeof row.name !== "string") {
    return null;
  }
  const total = toNumber(row.total);
  if (total <= 0) {
    return null;
  }
  return {
    exercise_id: row.exercise_id,
    name: row.name,
    step: Math.max(1, toNumber(row.step)),
    total,
    weight: toNullableNumber(row.weight),
    next_weight: toNullableNumber(row.next_weight),
    finished: row.finished === true,
  };
}

function parseSessionExerciseDetail(
  row: Record<string, unknown>,
): SessionExerciseDetail | null {
  if (typeof row.id !== "string" || !isRecord(row.exercise)) {
    return null;
  }

  return {
    ...mapSessionExercise(row),
    exercise: mapExercise(row.exercise),
    sets: mapRecordList(row.sets, (set) =>
      typeof set.id === "string" ? mapWorkoutSet(set) : null,
    ),
    previous: parsePreviousWork(row.previous),
    load_hint: row.load_hint === true,
  };
}

function parsePreviousWork(value: unknown): SessionPreviousWork | null {
  if (!isRecord(value)) {
    return null;
  }

  const feel = toSessionFeel(value.feel);
  const weight = toNullableNumber(value.weight);
  const reps = toNullableNumber(value.reps);
  const seconds = toNullableNumber(value.seconds);
  if ((weight == null || weight <= 0) && feel == null) {
    return null;
  }

  const rir = toNullableNumber(value.rir);
  return {
    weight: weight != null && weight > 0 ? weight : null,
    reps: reps != null && reps > 0 ? reps : null,
    seconds: seconds != null && seconds > 0 ? seconds : null,
    rir: rir != null && rir >= 0 ? rir : null,
    feel,
    same_phase: value.same_phase !== false,
    hold: value.hold === true,
  };
}

function parseBeats(value: unknown): SessionBeats | null {
  if (!isRecord(value) || !Array.isArray(value.peaks)) {
    return null;
  }

  const peaks = value.peaks.flatMap((row) => {
    if (!isRecord(row) || typeof row.exercise_id !== "string") {
      return [];
    }
    const prior = toNullableNumber(row.prior_peak);
    const priorOn =
      typeof row.prior_on === "string" && isIsoDate(row.prior_on)
        ? row.prior_on
        : null;
    const priorPeak = prior != null && prior > 0 ? prior : null;
    const priorE1 = toNullableNumber(row.prior_e1rm);
    return [
      {
        exercise_id: row.exercise_id,
        prior_peak: priorPeak,
        prior_on: priorPeak == null ? null : priorOn,
        prior_e1rm: priorE1 != null && priorE1 > 0 ? priorE1 : null,
      },
    ];
  });

  return {
    body_weight: toNullableNumber(value.body_weight),
    peaks,
  };
}

function parseRaiseOffer(
  row: Record<string, unknown>,
): SessionMaxRaiseOffer | null {
  if (typeof row.exercise_id !== "string" || typeof row.name !== "string") {
    return null;
  }

  const from_weight = toNumber(row.from_weight);
  const to_weight = toNumber(row.to_weight);
  if (from_weight <= 0 || to_weight <= 0) {
    return null;
  }

  return {
    exercise_id: row.exercise_id,
    name: row.name,
    from_weight,
    to_weight,
  };
}
