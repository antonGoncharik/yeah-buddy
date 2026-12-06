import { FOOD_STATES } from "@/entities/food/@x/ai";
import {
  AI_LABEL_EMPTY,
  AI_LABEL_FAILED,
  AI_PLATE_LIMIT,
  AI_PLATE_OFF,
} from "@/shared/lib/core";
import { ReviewError } from "./errors";
import { generateGeminiJson, readGeminiKeys } from "./gemini";
import { parseFoodLabelPayload } from "./label-parse";
import type { FoodLabelResult } from "./label-types";
import { refundAiSlot, takeAiSlot } from "./quota";

const COOLDOWN_MS = 4_000;
const lastWrite = new Map<string, number>();

const SYSTEM_PROMPT = `Ты читаешь таблицу пищевой ценности (КБЖУ) с фото упаковки продукта.

Правила:
- Если на фото нет читаемой таблицы пищевой ценности или чисел белков/жиров/углеводов — верни found=false, остальные числа 0, name="".
- protein_per_100, fat_per_100, carbs_per_100 — строго на 100 г (или 100 мл для напитков).
- Если на этикетке значения указаны ТОЛЬКО на порцию (например, «на порцию 60 г») и нет колонки «на 100 г», пересчитай пропорционально на 100 г.
- Если указаны и кДж, и ккал — в kcal_per_100 бери только ккал, не кДж.
- Если какого-то нутриента нет (например, «углеводы 0 г» или «<0.5 г») — ставь 0 (или 0.5).
- name — короткое понятное название продукта с упаковки, если видно (например: «Творог 5%», «Батончик Bombbar малина», «Йогурт греческий 2%»). Без лишнего маркетинга, без веса в названии. Если название не видно на кадре — пустая строка "".
- portion_g — масса нетто упаковки или размер одной порции в граммах/мл, если число чётко видно на фото (например 180 для пачки 180 г, 60 для батончика 60 г, 330 для бутылки 330 мл). Если не видно или это большая пачка >1000 г без порции — 0.
- state:
  - "liquid" — молоко, кефир, питьевой йогурт, сок, коктейль, напиток
  - "dry" — крупы, макароны, овсянка, мука, протеин/порошок, орехи/хлопья
  - "raw" — сырое мясо, птица, рыба, овощи
  - "cooked" — готовое блюдо к разогреву
  - "as_is" — творог, сыр, батончик, хлеб, соус, сладости, снеки, консервы и всё остальное, что едят сразу.`;

const LABEL_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    found: { type: "boolean" },
    name: { type: "string" },
    protein_per_100: { type: "number" },
    fat_per_100: { type: "number" },
    carbs_per_100: { type: "number" },
    kcal_per_100: { type: "number" },
    state: { type: "string", enum: [...FOOD_STATES] },
    portion_g: { type: "number" },
  },
  required: [
    "found",
    "name",
    "protein_per_100",
    "fat_per_100",
    "carbs_per_100",
  ],
} as const;

export async function analyzeFoodLabel(
  userId: string,
  image: { mimeType: string; data: string },
): Promise<FoodLabelResult> {
  const keys = readGeminiKeys("plate");
  if (keys.length === 0) {
    throw new ReviewError("NO_KEY", AI_PLATE_OFF);
  }

  const now = Date.now();
  const previous = lastWrite.get(userId) ?? 0;
  if (now - previous < COOLDOWN_MS) {
    throw new ReviewError("BUSY", "Подожди немного и нажми ещё раз.");
  }

  const slot = await takeAiSlot(userId, "plate");
  try {
    const payload = await generateGeminiJson({
      keys,
      system: SYSTEM_PROMPT,
      parts: [
        { inlineData: { mimeType: image.mimeType, data: image.data } },
        { text: "Прочитай КБЖУ на 100 г с этикетки." },
      ],
      schema: LABEL_RESPONSE_SCHEMA,
      temperature: 0.1,
      timeoutMs: 30_000,
      maxOutputTokens: 1_024,
      failedMessage: AI_LABEL_FAILED,
      limitMessage: AI_PLATE_LIMIT,
      thinkingLevel: "minimal",
      purpose: "plate",
    });

    const parsed = parseFoodLabelPayload(payload);
    if (!parsed) {
      throw new ReviewError("EMPTY", AI_LABEL_EMPTY);
    }

    lastWrite.set(userId, Date.now());
    return { ...parsed, remaining: slot.remaining };
  } catch (error) {
    await refundAiSlot(userId, "plate");
    throw error;
  }
}
