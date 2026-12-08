import { phaseLabel, WORKOUT_KIND_LABELS } from "./labels";
import { formatSessionDate } from "./session-set-drafts";
import type { PhaseCircleProgress } from "./types/macro";
import type { SessionDetail } from "./types/session";

export function sessionScreenTitle(detail: SessionDetail | null): string {
  const session = detail?.session;
  return (
    detail?.template?.name ??
    (session ? WORKOUT_KIND_LABELS[session.workout_type] : "Тренировка")
  );
}

export function sessionScreenSubtitle(
  detail: SessionDetail | null,
  phaseCircle: PhaseCircleProgress | null,
): string | undefined {
  const session = detail?.session;
  if (!session) {
    return undefined;
  }

  const phasePart =
    phaseCircle && session.status !== "completed"
      ? phaseLabel(phaseCircle.phase_type, phaseCircle.phase_name)
      : detail?.phase
        ? phaseLabel(detail.phase.phase_type, detail.phase.name)
        : phaseCircle
          ? phaseLabel(phaseCircle.phase_type, phaseCircle.phase_name)
          : null;

  return [formatSessionDate(session.session_date), phasePart]
    .filter(Boolean)
    .join(" · ");
}

export function sessionScreenContentPadding(
  showStickyComplete: boolean,
  restLeft: number | null,
): string {
  if (!showStickyComplete) {
    return "flex flex-col gap-5 px-4 pb-4";
  }
  // The footer measures itself into this variable. Fallbacks cover the
  // first paint of the large rest plate, the finished rest, and the start row.
  if (restLeft != null && restLeft > 0) {
    return "flex flex-col gap-5 px-4 pb-[var(--session-sticky-height,42rem)]";
  }
  if (restLeft != null) {
    return "flex flex-col gap-5 px-4 pb-[var(--session-sticky-height,22rem)]";
  }
  return "flex flex-col gap-5 px-4 pb-[var(--session-sticky-height,12rem)]";
}
