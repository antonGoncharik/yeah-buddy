import {
  claimPackApplication,
  releasePackApplication,
} from "./pack-apply-idempotency";
import { applyMealPack } from "./pack-apply-meal";
import { applyMealsPack } from "./pack-apply-meals";
import { applyWorkoutsPack } from "./pack-apply-workouts";
import { PackLimitError, PackNotFoundError } from "./pack-errors";
import { loadOwnedOrPublic } from "./pack-load";
import { getPackDetail, savePackCopy } from "./pack-publish";
import type {
  MealPackPayload,
  MealsPackPayload,
  WorkoutsPackPayload,
} from "./payload";
import type { SharePackDetail } from "./types";

export {
  PackEmptyError,
  PackLimitError,
  PackNotFoundError,
} from "./pack-errors";
export {
  getPackDetail,
  listOwnedPacks,
  publishLivePack,
  publishMealPack,
  revokePack,
  savePackCopy,
} from "./pack-publish";

export async function applyPack(
  userId: string,
  token: string,
): Promise<SharePackDetail> {
  const pack = await loadOwnedOrPublic(token);
  if (!pack) {
    throw new PackNotFoundError();
  }

  const claim = await claimPackApplication(userId, pack.token);
  if (claim === "already") {
    return getPackDetail(userId, pack.token);
  }

  try {
    if (pack.kind === "meals") {
      await applyMealsPack(userId, pack.payload as MealsPackPayload);
    } else if (pack.kind === "workouts") {
      await applyWorkoutsPack(userId, pack.payload as WorkoutsPackPayload);
    } else {
      await applyMealPack(userId, pack.payload as MealPackPayload);
    }
  } catch (error) {
    try {
      await releasePackApplication(userId, pack.token);
    } catch (releaseError) {
      console.error(releaseError);
    }
    throw error;
  }

  let detailToken = pack.token;
  if (pack.owner_user_id !== userId) {
    try {
      const saved = await savePackCopy(userId, pack.token);
      detailToken = saved.token;
    } catch (error) {
      if (!(error instanceof PackLimitError)) {
        throw error;
      }
    }
  }

  return getPackDetail(userId, detailToken);
}
