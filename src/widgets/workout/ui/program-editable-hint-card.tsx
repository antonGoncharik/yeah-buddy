"use client";

import {
  PROGRAM_EDITABLE_HINT_BODY,
  PROGRAM_EDITABLE_HINT_TITLE,
} from "@/entities/workout";
import { GuideTipCard } from "@/widgets/guide/@x/workout";

export function ProgramEditableHintCard({
  onDismiss,
}: {
  onDismiss: () => void;
}) {
  return (
    <GuideTipCard
      tip={{
        id: "workouts",
        title: PROGRAM_EDITABLE_HINT_TITLE,
        body: PROGRAM_EDITABLE_HINT_BODY,
      }}
      onDismiss={onDismiss}
    />
  );
}
