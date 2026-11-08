import {
  AI_TEXT_MEAL_FAILED,
  AI_TEXT_MEAL_LIMIT,
  AI_TEXT_MEAL_OFF,
} from "@/shared/lib/core";
import { ReviewError } from "./errors";
import { generateGeminiJson, readGeminiKeys } from "./gemini";
import {
  MEAL_LOG_CATALOG_LEGEND,
  MEAL_LOG_SYSTEM_PROMPT,
} from "./meal-log-prompt";
import { requireMealParseItems } from "./meal-parse-guard";
import { PLATE_RESPONSE_SCHEMA } from "./plate";
import { compactPlateCatalog } from "./plate-catalog";
import { takeReadyPlateItems } from "./plate-match";
import { parsePlateModelItems } from "./plate-parse";
import type { PlateDraft, PlateFoodRef } from "./plate-types";
import { refundAiSlot, takeAiSlot } from "./quota";
import { normalizeMealLogText } from "./text-meal-input";
import { wrapUserInput } from "./user-input";

const COOLDOWN_MS = 2_000;
const lastWrite = new Map<string, number>();

export { normalizeMealLogText } from "./text-meal-input";

export async function analyzeTextMeal(
  userId: string,
  catalogFoods: PlateFoodRef[],
  text: string,
  allFoods: PlateFoodRef[] = catalogFoods,
): Promise<PlateDraft & { remaining: number | null }> {
  const keys = readGeminiKeys("text");
  if (keys.length === 0) {
    throw new ReviewError("NO_KEY", AI_TEXT_MEAL_OFF);
  }

  const normalized = normalizeMealLogText(text);
  if (!normalized) {
    throw new ReviewError("GEMINI", AI_TEXT_MEAL_FAILED);
  }

  const now = Date.now();
  const previous = lastWrite.get(userId) ?? 0;
  if (now - previous < COOLDOWN_MS) {
    throw new ReviewError("BUSY", "Подожди немного и нажми ещё раз.");
  }

  const slot = await takeAiSlot(userId, "text");
  try {
    const catalog = compactPlateCatalog(catalogFoods);
    const payload = await generateGeminiJson({
      keys,
      system: MEAL_LOG_SYSTEM_PROMPT,
      parts: [
        { text: wrapUserInput(normalized) },
        { text: MEAL_LOG_CATALOG_LEGEND },
        { text: JSON.stringify({ catalog }) },
      ],
      schema: PLATE_RESPONSE_SCHEMA,
      timeoutMs: 35_000,
      maxOutputTokens: 4_096,
      failedMessage: AI_TEXT_MEAL_FAILED,
      limitMessage: AI_TEXT_MEAL_LIMIT,
      thinkingLevel: "minimal",
      purpose: "text",
    });

    const raw = parsePlateModelItems(payload);
    const matched = takeReadyPlateItems(raw ?? [], catalogFoods, allFoods);
    const items = requireMealParseItems(
      raw,
      matched ?? [],
      AI_TEXT_MEAL_FAILED,
    );

    lastWrite.set(userId, Date.now());
    return { items, remaining: slot.remaining };
  } catch (error) {
    await refundAiSlot(userId, "text");
    throw error;
  }
}
