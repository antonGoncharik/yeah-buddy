import {
  encodeMuscleWeekCard,
  loadMuscleWeekCard,
  MUSCLE_WEEK_CARD_EMPTY,
  muscleWeekCardCaption,
  muscleWeekCardPhotoUrl,
  muscleWeekInlineResults,
} from "@/entities/share/index.server";
import { postPreparedCardShare } from "@/features/share/index.server";
import { sessionRoute } from "@/shared/api/index.server";

export const POST = sessionRoute((session) =>
  postPreparedCardShare(session, {
    load: loadMuscleWeekCard,
    empty: MUSCLE_WEEK_CARD_EMPTY,
    encode: encodeMuscleWeekCard,
    results: muscleWeekInlineResults,
    photoUrl: muscleWeekCardPhotoUrl,
    caption: muscleWeekCardCaption,
    channel: "muscle_week",
  }),
);
