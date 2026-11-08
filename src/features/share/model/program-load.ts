import {
  type FeaturedProgramDetail,
  featuredProgramPreset,
  featuredProgramView,
  isPublicProgramId,
} from "@/entities/share";
import { matchProgramPresetId } from "@/entities/workout";
import { listTemplates } from "@/entities/workout/index.server";

import { getProgramShareUrl } from "@/features/telegram/@x/share/index.server";

export class FeaturedProgramNotFoundError extends Error {
  constructor() {
    super("Нет такой программы.");
    this.name = "FeaturedProgramNotFoundError";
  }
}

export async function loadFeaturedProgramDetail(
  userId: string,
  id: string,
): Promise<FeaturedProgramDetail> {
  if (!isPublicProgramId(id)) {
    throw new FeaturedProgramNotFoundError();
  }

  const templates = await listTemplates(userId);
  return featuredProgramView(featuredProgramPreset(id), {
    share_url: await getProgramShareUrl(id),
    applied: matchProgramPresetId(templates) === id,
  });
}
