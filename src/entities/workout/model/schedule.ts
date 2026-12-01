import { isRecord, mapRecordList } from "@/shared/api";
import { isIsoDate, nextIsoDate } from "@/shared/lib/calendar";
import { pickNextTemplate } from "./rotation-pick";
import type { SessionStatus } from "./types/core";

export type WorkoutScheduleState = "training" | "rest";

export interface WorkoutScheduleOverride {
  id: string;
  user_id: string;
  scheduled_date: string;
  state: WorkoutScheduleState;
  template_id: string | null;
  updated_at: string;
}

export type ScheduleDaySource =
  | "session_completed"
  | "session_planned"
  | "override_training"
  | "override_rest"
  | "weekday"
  | "unscheduled";

export interface ProjectedScheduleDay {
  date: string;
  isoWeekday: number;
  source: ScheduleDaySource;
  isTraining: boolean;
  templateId: string | null;
  templateName: string | null;
  pinnedTemplateId: string | null;
  sessionStatus: SessionStatus | null;
}

export const WEEKDAY_SHORT_LABELS = [
  "Пн",
  "Вт",
  "Ср",
  "Чт",
  "Пт",
  "Сб",
  "Вс",
] as const;

export const WORKOUT_RHYTHM_PRESETS: ReadonlyArray<{
  id: string;
  label: string;
  weekdays: readonly number[];
}> = [
  { id: "free", label: "Свободно", weekdays: [] },
  { id: "mwf", label: "Пн · Ср · Пт", weekdays: [1, 3, 5] },
  { id: "tts", label: "Вт · Чт · Сб", weekdays: [2, 4, 6] },
  { id: "upper_lower_4", label: "Пн · Вт · Чт · Пт", weekdays: [1, 2, 4, 5] },
];

export function isoWeekdayFromDate(date: string): number {
  const parts = date.split("-");
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day)
  ) {
    return 1;
  }
  const utcDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return utcDay === 0 ? 7 : utcDay;
}

export function normalizeTrainingWeekdays(
  weekdays: readonly number[],
): number[] {
  const set = new Set<number>();
  for (const day of weekdays) {
    if (Number.isInteger(day) && day >= 1 && day <= 7) {
      set.add(day);
    }
  }
  return [...set].sort((a, b) => a - b);
}

const MAX_DATE_RANGE_DAYS = 120;

export function buildDateRange(startDate: string, endDate: string): string[] {
  if (!isIsoDate(startDate) || !isIsoDate(endDate) || startDate > endDate) {
    return [];
  }
  const out: string[] = [];
  let cursor = startDate;
  while (cursor <= endDate && out.length < MAX_DATE_RANGE_DAYS) {
    out.push(cursor);
    if (cursor === endDate) {
      break;
    }
    cursor = nextIsoDate(cursor);
  }
  return out;
}

export function formatWeekdaysSummary(weekdays: readonly number[]): string {
  const normalized = normalizeTrainingWeekdays(weekdays);
  if (normalized.length === 0) {
    return "Свободная очередь";
  }
  if (normalized.length === 7) {
    return "Каждый день";
  }
  return normalized
    .map((day) => WEEKDAY_SHORT_LABELS[day - 1] ?? "")
    .filter(Boolean)
    .join(" · ");
}

export function projectWorkoutSchedule<
  TTemplate extends { id: string; name: string },
>(input: {
  dates: readonly string[];
  today: string;
  trainingWeekdays: readonly number[];
  overrides: readonly {
    scheduled_date: string;
    state: WorkoutScheduleState;
    template_id: string | null;
  }[];
  sessions: readonly {
    session_date: string;
    status: SessionStatus;
    template_id: string | null;
  }[];
  activeTemplates: readonly TTemplate[];
  allTemplateNames?: ReadonlyMap<string, string>;
  skipTemplateIds: readonly string[];
  lastCompletedTemplateId: string | null;
}): ProjectedScheduleDay[] {
  const weekdaySet = new Set(normalizeTrainingWeekdays(input.trainingWeekdays));
  const overrideByDate = new Map(
    input.overrides.map((item) => [item.scheduled_date, item]),
  );

  // Prefer completed over planned over skipped if multiple rows exist on one date.
  const sessionByDate = new Map<
    string,
    { status: SessionStatus; template_id: string | null }
  >();
  for (const session of input.sessions) {
    const existing = sessionByDate.get(session.session_date);
    if (
      !existing ||
      sessionPriority(session.status) > sessionPriority(existing.status)
    ) {
      sessionByDate.set(session.session_date, session);
    }
  }

  const nameById = new Map<string, string>();
  if (input.allTemplateNames) {
    for (const [id, name] of input.allTemplateNames) {
      nameById.set(id, name);
    }
  }
  for (const tpl of input.activeTemplates) {
    nameById.set(tpl.id, tpl.name);
  }

  let cursorLastId = input.lastCompletedTemplateId;
  let pendingSkips: string[] = [...input.skipTemplateIds];

  const sortedDates = [...input.dates].sort();
  const result: ProjectedScheduleDay[] = [];

  for (const date of sortedDates) {
    const isoWeekday = isoWeekdayFromDate(date);
    const session = sessionByDate.get(date) ?? null;
    const override = overrideByDate.get(date) ?? null;

    // 1. Past dates (< today): only real completed/planned sessions count as training;
    // missed past weekdays never consume or block the live queue.
    if (date < input.today) {
      if (
        session &&
        (session.status === "completed" || session.status === "planned")
      ) {
        result.push({
          date,
          isoWeekday,
          source:
            session.status === "completed"
              ? "session_completed"
              : "session_planned",
          isTraining: true,
          templateId: session.template_id,
          templateName: session.template_id
            ? (nameById.get(session.template_id) ?? null)
            : null,
          pinnedTemplateId: override?.template_id ?? null,
          sessionStatus: session.status,
        });
      } else {
        result.push({
          date,
          isoWeekday,
          source: override?.state === "rest" ? "override_rest" : "unscheduled",
          isTraining: false,
          templateId: null,
          templateName: null,
          pinnedTemplateId: null,
          sessionStatus: session?.status ?? null,
        });
      }
      continue;
    }

    // 2. Today or future date with an existing session row
    if (session) {
      if (session.status === "completed" || session.status === "planned") {
        if (session.template_id) {
          cursorLastId = session.template_id;
          pendingSkips = [];
        }
        result.push({
          date,
          isoWeekday,
          source:
            session.status === "completed"
              ? "session_completed"
              : "session_planned",
          isTraining: true,
          templateId: session.template_id,
          templateName: session.template_id
            ? (nameById.get(session.template_id) ?? null)
            : null,
          pinnedTemplateId: override?.template_id ?? null,
          sessionStatus: session.status,
        });
        continue;
      }

      if (session.status === "skipped") {
        result.push({
          date,
          isoWeekday,
          source: "override_rest",
          isTraining: false,
          templateId: null,
          templateName: null,
          pinnedTemplateId: null,
          sessionStatus: "skipped",
        });
        continue;
      }
    }

    // 3. Explicit date override ('rest' or 'training')
    if (override) {
      if (override.state === "rest") {
        result.push({
          date,
          isoWeekday,
          source: "override_rest",
          isTraining: false,
          templateId: null,
          templateName: null,
          pinnedTemplateId: null,
          sessionStatus: null,
        });
        continue;
      }

      const pinned =
        override.template_id && nameById.has(override.template_id)
          ? override.template_id
          : null;
      const picked = pinned
        ? { id: pinned, name: nameById.get(pinned) ?? null }
        : pickNextTemplate(input.activeTemplates, pendingSkips, cursorLastId);

      if (picked?.id) {
        cursorLastId = picked.id;
        pendingSkips = [];
      }

      result.push({
        date,
        isoWeekday,
        source: "override_training",
        isTraining: true,
        templateId: picked?.id ?? null,
        templateName: picked?.name ?? null,
        pinnedTemplateId: pinned,
        sessionStatus: null,
      });
      continue;
    }

    // 4. Recurring weekly rhythm
    if (weekdaySet.has(isoWeekday)) {
      const picked = pickNextTemplate(
        input.activeTemplates,
        pendingSkips,
        cursorLastId,
      );
      if (picked?.id) {
        cursorLastId = picked.id;
        pendingSkips = [];
      }
      result.push({
        date,
        isoWeekday,
        source: "weekday",
        isTraining: true,
        templateId: picked?.id ?? null,
        templateName: picked?.name ?? null,
        pinnedTemplateId: null,
        sessionStatus: null,
      });
      continue;
    }

    // 5. Unscheduled rest day
    result.push({
      date,
      isoWeekday,
      source: "unscheduled",
      isTraining: false,
      templateId: null,
      templateName: null,
      pinnedTemplateId: null,
      sessionStatus: null,
    });
  }

  return result;
}

function sessionPriority(status: SessionStatus): number {
  if (status === "completed") return 3;
  if (status === "planned") return 2;
  return 1;
}

const VALID_SOURCES = new Set<ScheduleDaySource>([
  "session_completed",
  "session_planned",
  "override_training",
  "override_rest",
  "weekday",
  "unscheduled",
]);

export function parseProjectedScheduleDay(
  row: Record<string, unknown>,
): ProjectedScheduleDay | null {
  if (typeof row.date !== "string" || !isIsoDate(row.date)) {
    return null;
  }
  const source =
    typeof row.source === "string" &&
    VALID_SOURCES.has(row.source as ScheduleDaySource)
      ? (row.source as ScheduleDaySource)
      : "unscheduled";
  const sessionStatus =
    row.sessionStatus === "completed" ||
    row.sessionStatus === "planned" ||
    row.sessionStatus === "skipped"
      ? row.sessionStatus
      : null;
  const isoWeekday =
    typeof row.isoWeekday === "number" &&
    row.isoWeekday >= 1 &&
    row.isoWeekday <= 7
      ? row.isoWeekday
      : isoWeekdayFromDate(row.date);

  return {
    date: row.date,
    isoWeekday,
    source,
    isTraining: row.isTraining === true,
    templateId: typeof row.templateId === "string" ? row.templateId : null,
    templateName:
      typeof row.templateName === "string" ? row.templateName : null,
    pinnedTemplateId:
      typeof row.pinnedTemplateId === "string" ? row.pinnedTemplateId : null,
    sessionStatus,
  };
}

export function readScheduleDays(data: unknown): ProjectedScheduleDay[] {
  if (!isRecord(data)) {
    return [];
  }
  return mapRecordList(
    data.schedule_days ?? data.days,
    parseProjectedScheduleDay,
  );
}

export function readTrainingWeekdays(data: unknown): number[] {
  if (!isRecord(data) || !Array.isArray(data.training_weekdays)) {
    return [];
  }
  return normalizeTrainingWeekdays(
    data.training_weekdays.filter(
      (item): item is number => typeof item === "number",
    ),
  );
}
