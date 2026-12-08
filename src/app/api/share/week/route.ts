import {
  encodeWeekCard,
  loadWeekCard,
  WEEK_CARD_EMPTY,
  weekCardCaption,
  weekCardPhotoUrl,
  weekInlineResults,
} from "@/entities/share/index.server";
import { postPreparedCardShare } from "@/features/share/index.server";
import { sessionRoute } from "@/shared/api/index.server";

export const POST = sessionRoute((session) =>
  postPreparedCardShare(session, {
    load: loadWeekCard,
    empty: WEEK_CARD_EMPTY,
    encode: encodeWeekCard,
    results: weekInlineResults,
    photoUrl: weekCardPhotoUrl,
    caption: weekCardCaption,
    channel: "week",
  }),
);
