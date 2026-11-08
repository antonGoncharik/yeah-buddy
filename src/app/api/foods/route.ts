import { getUserCalendarToday } from "@/entities/day/index.server";

import {
  foodInputSchema,
  parseFoodListFilter,
  rankFavoriteOffers,
} from "@/entities/food";
import {
  createFood,
  foodsAreStarterOnly,
  listFavoriteOfferHits,
  listFoods,
} from "@/entities/food/index.server";

import { failRoute, jsonOk, parseJsonSchema } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

export const GET = sessionRoute(async (session, request) => {
  const params = new URL(request.url).searchParams;
  const filter = parseFoodListFilter(params.get("filter"));
  const search = params.get("q");

  try {
    const today = await getUserCalendarToday(session.userId);
    const [foods, hits, starterOnly] = await Promise.all([
      listFoods(session.userId, filter, { search }),
      listFavoriteOfferHits(session.userId, today),
      foodsAreStarterOnly(session.userId),
    ]);
    return jsonOk({
      foods,
      favoriteOffers: rankFavoriteOffers(hits, today),
      starterOnly,
    });
  } catch (error) {
    return failRoute(error);
  }
});

export const POST = sessionRoute(async (session, request) => {
  const parsed = await parseJsonSchema(request, foodInputSchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  try {
    const food = await createFood(session.userId, parsed.data);
    return jsonOk({ food });
  } catch (error) {
    return failRoute(error);
  }
});
