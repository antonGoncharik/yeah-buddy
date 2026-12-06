import { ApiError } from "@/shared/api";
import {
  AI_LABEL_FAILED,
  AI_PLATE_PHOTO_FAILED,
  readApiError,
} from "@/shared/lib/core";
import { parseFoodLabelResult } from "./label-parse";
import type { FoodLabelResult } from "./label-types";
import { compressPlateImage } from "./read-plate-image";

export async function requestFoodLabel(file: File): Promise<FoodLabelResult> {
  let blob: Blob;
  try {
    blob = await compressPlateImage(file);
  } catch (caught) {
    if (caught instanceof Error && caught.message === "too-heavy") {
      throw new Error("Фото слишком тяжёлое.");
    }
    throw new Error(AI_PLATE_PHOTO_FAILED);
  }

  const body = new FormData();
  body.append("image", blob, "label.jpg");

  const response = await fetch("/api/ai/label", {
    method: "POST",
    body,
  });

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = readApiError(payload) ?? AI_LABEL_FAILED;
    throw new ApiError(message, response.status, payload);
  }

  const parsed = parseFoodLabelResult(payload);
  if (!parsed) {
    throw new Error(AI_LABEL_FAILED);
  }

  return parsed;
}
