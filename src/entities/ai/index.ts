export type {
  AssistantAction,
  AssistantActionCard,
} from "./model/assistant/actions-public";
export { confirmAssistantAction } from "./model/assistant/confirm-client";
export {
  ASSISTANT_ANSWER_MAX,
  ASSISTANT_HISTORY_TURNS,
  ASSISTANT_MESSAGE_MAX,
} from "./model/assistant/limits";
export type {
  AssistantBlock,
  AssistantInline,
} from "./model/assistant/message";
export { parseAssistantMessage } from "./model/assistant/message";
export { requestAssistantReply } from "./model/assistant/request";
export type {
  StoredAssistantActionState,
  StoredAssistantThread,
  StoredAssistantTurn,
} from "./model/assistant/thread-storage";
export {
  ASSISTANT_THREAD_STORAGE_KEY,
  parseStoredAssistantThread,
  serializeAssistantThread,
} from "./model/assistant/thread-storage";
export type {
  ConsistencyCell,
  ConsistencyGrid,
  ConsistencyKind,
} from "./model/consistency-grid";
export { buildConsistencyGrid } from "./model/consistency-grid";

export { reviewCtaReady } from "./model/coverage";
export { readDictateAudioPart } from "./model/dictate-audio";
export { ReviewError, reviewStatus } from "./model/errors";
export { formatG, formatKcalPlain, formatPct } from "./model/format";
export {
  getGeminiDictateApiKey,
  getGeminiPlateApiKey,
  getGeminiTextApiKey,
  readGeminiKeys,
} from "./model/gemini";
export { requestFoodLabel } from "./model/label-client";
export {
  formatLabelMacro,
  parseFoodLabelPayload,
  parseFoodLabelResult,
} from "./model/label-parse";
export type { FoodLabelDraft, FoodLabelResult } from "./model/label-types";
export { parseRemaining, parseReviewSnapshot } from "./model/parse-review";
export {
  clearPendingFoodLabel,
  peekPendingFoodLabel,
  stashPendingFoodLabel,
} from "./model/pending-food-label";
export { rankPlateCatalog, toPlateFoodRef } from "./model/plate-catalog";
export type {
  PlateLumpPatch,
  PlatePicker,
  PlateRow,
  PlateStatus,
} from "./model/plate-draft";
export {
  emptyLumpRow,
  foodRowFromPick,
  foodRowToLump,
  mergeFoodRows,
  patchLumpRow,
  rememberPreview,
  requestPlateDraft,
  revokePreview,
  rowNativeGrams,
  rowYield,
  setRowGrams,
  toPlateRow,
  withGramsMode,
} from "./model/plate-draft";
export {
  commitItemsFromRows,
  plateRowsReadyToSave,
  toCommitItem,
} from "./model/plate-draft-commit";
export { PLATE_IMAGE_MAX_BYTES, readPlateImagePart } from "./model/plate-image";
export { parsePlateDraft } from "./model/plate-parse";
export type { PlateDraftItem } from "./model/plate-types";
export {
  dictateRemainingLine,
  plateRemainingLine,
  textMealRemainingLine,
} from "./model/quota-copy";
export type { ReviewRange } from "./model/range";
export { isReviewRange } from "./model/range";
export {
  compressPlateImage,
  fitPlateCaptureSize,
} from "./model/read-plate-image";
export {
  assistantBackHref,
  reviewBackHref,
  reviewHref,
} from "./model/review-nav";
export { isReviewOfferSeen, markReviewOfferSeen } from "./model/review-seen";
export { reviewRecentWeekLine } from "./model/review-week-line";
export { WEIGHT_DELTA_KG } from "./model/signal-nutrition";
export {
  LOG_GAP_DAYS,
  longestLogGap,
  worstKcalDays,
  worstProteinDays,
} from "./model/signal-nutrition-window";
export {
  DICTATE_AUDIO_MAX_BYTES,
  formatSpeechClock,
  SPEECH_MAX_SECONDS,
  speechBlobToWav,
} from "./model/speech-wav";
export { normalizeMealLogText } from "./model/text-meal-input";

export type {
  ReviewAverages,
  ReviewBrief,
  ReviewDayRow,
  ReviewMaxRow,
  ReviewSnapshot,
  ReviewText,
} from "./model/types";
