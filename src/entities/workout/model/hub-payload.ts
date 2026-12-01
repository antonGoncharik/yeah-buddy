import { isRecord, mapRecordList, readKeyedRecord } from "@/shared/api";
import { readPhaseCircle } from "./hints";
import {
  mapExercise,
  mapWorkoutTemplate,
  parseExerciseWithMax,
  parseMacroCycle,
  parseMacroRecap,
  parsePhaseMaxRow,
  parseWorkoutPhase,
  parseWorkoutSession,
} from "./map-rows";
import { toNumber } from "./numbers";
import { parseSkipTemplateIds } from "./parse-formulas";
import {
  type ProjectedScheduleDay,
  readScheduleDays,
  readTrainingWeekdays,
} from "./schedule";
import { parseTemplateSlot } from "./slot-plan-schema";
import type { ExerciseWithMax } from "./types/core";
import type {
  CurrentMacroState,
  PlannedCyclePhase,
  WorkoutTemplateDetail,
} from "./types/macro";
import type { RecentWorkoutSession, WorkoutSession } from "./types/session";

export function readExercises(data: unknown): ExerciseWithMax[] {
  if (!isRecord(data)) {
    return [];
  }

  return mapRecordList(data.exercises, (row) => parseExerciseWithMax(row));
}

export function readTemplates(data: unknown): WorkoutTemplateDetail[] {
  if (!isRecord(data)) {
    return [];
  }

  return mapRecordList(data.templates, parseTemplateDetail);
}

export function readMacro(data: unknown): CurrentMacroState | null {
  return parseCurrentMacroState(data);
}

export function parseCurrentMacroState(
  data: unknown,
): CurrentMacroState | null {
  if (!isRecord(data) || !("macro" in data)) {
    return null;
  }

  return {
    macro: parseMacroCycle(data.macro),
    phase: parseWorkoutPhase(data.phase),
    phases: mapRecordList(data.phases, (row) => parseWorkoutPhase(row)),
    maxes: mapRecordList(data.maxes, parsePhaseMaxRow),
    planned_cycle: parsePlannedCycle(data.planned_cycle),
    phase_circle: readPhaseCircle(data),
    last_recap: parseMacroRecap(data.last_recap),
  };
}

function parsePlannedCycle(value: unknown): PlannedCyclePhase[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((row) => {
    if (
      !isRecord(row) ||
      typeof row.key !== "string" ||
      row.key.trim() === "" ||
      typeof row.name !== "string" ||
      row.name.trim() === ""
    ) {
      return [];
    }
    return [{ key: row.key, name: row.name.trim() }];
  });
}

export function readCanUnskip(data: unknown): boolean {
  return isRecord(data) && data.can_unskip === true;
}

export function readSkipTemplateIds(data: unknown): string[] {
  if (!isRecord(data)) {
    return [];
  }
  return parseSkipTemplateIds({
    skip_template_ids: data.skip_template_ids,
  });
}

export function readQueueLastTemplateId(data: unknown): string | null {
  if (!isRecord(data)) {
    return null;
  }
  const id = data.queue_last_template_id;
  return typeof id === "string" && id.length > 0 ? id : null;
}

export function readCanBackfillYesterday(data: unknown): boolean {
  return isRecord(data) && data.can_backfill_yesterday === true;
}

export function readTodaySession(data: unknown): WorkoutSession | null {
  if (!isRecord(data)) {
    return null;
  }

  return parseWorkoutSession(data.session);
}

export function readTemplate(
  data: unknown,
  key: "next_template" | "session_template" | "following_template",
): WorkoutTemplateDetail | null {
  if (!isRecord(data)) {
    return null;
  }

  return parseTemplateDetail(data[key]);
}

export function readUnfinished(data: unknown): RecentWorkoutSession[] {
  if (!isRecord(data)) {
    return [];
  }

  return mapRecordList(data.unfinished, parseRecentSession);
}

export function readRecent(data: unknown): RecentWorkoutSession[] {
  if (!isRecord(data)) {
    return [];
  }

  return mapRecordList(data.recent, parseRecentSession);
}

export function readCompletedSessions(data: unknown): number {
  return isRecord(data) ? toNumber(data.completed_sessions) : 0;
}

export type HubSessionState = {
  session: WorkoutSession | null;
  sessionTemplate: WorkoutTemplateDetail | null;
  nextTemplate: WorkoutTemplateDetail | null;
  followingTemplate: WorkoutTemplateDetail | null;
  unfinished: RecentWorkoutSession[];
  recent: RecentWorkoutSession[];
  phaseCircle: ReturnType<typeof readPhaseCircle>;
  canUnskip: boolean;
  queueLastTemplateId: string | null;
  skipTemplateIds: string[];
  canBackfillYesterday: boolean;
  trainingWeekdays: number[];
  scheduleDays: ProjectedScheduleDay[];
  scheduledTraining: boolean;
  scheduleManaged: boolean;
};

export const EMPTY_HUB_SESSION: HubSessionState = {
  session: null,
  sessionTemplate: null,
  nextTemplate: null,
  followingTemplate: null,
  unfinished: [],
  recent: [],
  phaseCircle: null,
  canUnskip: false,
  queueLastTemplateId: null,
  skipTemplateIds: [],
  canBackfillYesterday: false,
  trainingWeekdays: [],
  scheduleDays: [],
  scheduledTraining: false,
  scheduleManaged: false,
};

export function readHubSessionState(data: unknown): HubSessionState {
  return {
    session: readTodaySession(data),
    sessionTemplate: readTemplate(data, "session_template"),
    nextTemplate: readTemplate(data, "next_template"),
    followingTemplate: readTemplate(data, "following_template"),
    unfinished: readUnfinished(data),
    recent: readRecent(data),
    phaseCircle: readPhaseCircle(data),
    canUnskip: readCanUnskip(data),
    queueLastTemplateId: readQueueLastTemplateId(data),
    skipTemplateIds: readSkipTemplateIds(data),
    canBackfillYesterday: readCanBackfillYesterday(data),
    trainingWeekdays: readTrainingWeekdays(data),
    scheduleDays: readScheduleDays(data),
    scheduledTraining: isRecord(data) && data.scheduled_training === true,
    scheduleManaged: isRecord(data) && data.schedule_managed === true,
  };
}

export function isRestFoodDay(data: unknown): boolean {
  const day = readKeyedRecord(data, "day");
  return day?.is_training_day === false;
}

export function parseTemplateDetail(
  value: unknown,
): WorkoutTemplateDetail | null {
  if (!isRecord(value) || typeof value.id !== "string") {
    return null;
  }

  const exercises = mapRecordList(value.exercises, (row) =>
    typeof row.id === "string" ? mapExercise(row) : null,
  );
  const slots = mapRecordList(value.slots, parseTemplateSlot);
  return {
    ...mapWorkoutTemplate(value),
    exercises,
    // Older payloads have no slots: every exercise goes by the shared scheme.
    slots:
      slots.length === exercises.length
        ? slots
        : exercises.map((exercise) => ({
            exercise_id: exercise.id,
            plan: null,
          })),
  };
}

export function parseRecentSession(
  row: Record<string, unknown>,
): RecentWorkoutSession | null {
  const session = parseWorkoutSession(row.session);
  if (!session) {
    return null;
  }

  return {
    session,
    template_name:
      typeof row.template_name === "string" ? row.template_name : null,
    summary: typeof row.summary === "string" ? row.summary : null,
    plan_hit: toNumber(row.plan_hit),
    plan_total: toNumber(row.plan_total),
    close_kind:
      row.close_kind === "edited"
        ? "edited"
        : row.close_kind === "as_planned"
          ? "as_planned"
          : null,
  };
}
