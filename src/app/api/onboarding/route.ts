import {
  completeOnboarding,
  getOnboardingState,
  onboardingCompleteSchema,
} from "@/entities/onboarding/index.server";

import { ProgramNotOfferedError } from "@/entities/workout/index.server";

import { failRoute, jsonOk, parseJsonSchema, whenError } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

export const GET = sessionRoute(async (session) => {
  const onboarding = await getOnboardingState(session.userId);
  return jsonOk({ onboarding });
});

export const POST = sessionRoute(async (session, request) => {
  const parsed = await parseJsonSchema(request, onboardingCompleteSchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  try {
    const onboarding = await completeOnboarding(session.userId, parsed.data);
    return jsonOk({ onboarding });
  } catch (error) {
    return failRoute(error, [whenError(ProgramNotOfferedError, 403)]);
  }
});
