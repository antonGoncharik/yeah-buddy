import { redirect } from "next/navigation";

import { PlateScreen } from "@/_pages/today/plate";
import { getAiQuota } from "@/entities/ai/index.server";

import {
  isIsoDate,
  isWritableDayDate,
  todayHomeHref,
  withDateQuery,
} from "@/entities/day";
import { resolveRequestToday } from "@/entities/day/index.server";

import { getSession } from "@/shared/lib/auth/index.server";
import { AppHeader } from "@/shared/ui/app-header";

export default async function PlateMealPage({
  params,
  searchParams,
}: {
  params: Promise<{ mealId: string }>;
  searchParams: Promise<{
    date?: string | string[];
    chatDraft?: string | string[];
  }>;
}) {
  const { mealId } = await params;
  const query = await searchParams;
  const date = readDate(query.date);
  const chatDraftToken = readChatDraft(query.chatDraft);
  const today = await resolveRequestToday();
  const homeHref = todayHomeHref(date, today);

  if (date && !isWritableDayDate(date, today)) {
    redirect(homeHref);
  }

  const session = await getSession();
  const quota = session
    ? await getAiQuota(session.userId, "plate")
    : { configured: false, remaining: 0 };

  return (
    <div className="flex flex-col gap-4">
      <AppHeader
        title="С тарелки"
        backHref={withDateQuery(`/today/meals/${mealId}/add`, date, today)}
      />
      <PlateScreen
        mealId={mealId}
        date={date ?? today}
        doneHref={homeHref}
        configured={quota.configured}
        remaining={quota.remaining}
        chatDraftToken={chatDraftToken}
      />
    </div>
  );
}

function readDate(value: string | string[] | undefined): string | null {
  if (typeof value !== "string" || !isIsoDate(value)) {
    return null;
  }

  return value;
}

function readChatDraft(value: string | string[] | undefined): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}
