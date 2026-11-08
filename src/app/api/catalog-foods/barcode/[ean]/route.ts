import { parseBarcodeEan } from "@/entities/food";
import {
  CatalogFoodNotFoundError,
  lookupCatalogBarcode,
} from "@/entities/food/index.server";

import {
  failRoute,
  jsonError,
  jsonOk,
  rateLimitUser,
  whenError,
} from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

import { CHECK_FIELDS } from "@/shared/lib/core";

type RouteContext = {
  params: Promise<{ ean: string }>;
};

export const dynamic = "force-dynamic";

export const GET = sessionRoute(
  async (session, _request, context: RouteContext) => {
    const limited = rateLimitUser(session.userId, "barcode", 30, 60_000);
    if (limited) {
      return limited;
    }

    const { ean } = await context.params;
    if (!parseBarcodeEan(ean)) {
      return jsonError(CHECK_FIELDS, 400);
    }

    try {
      const food = await lookupCatalogBarcode(ean);
      return jsonOk({ food });
    } catch (error) {
      return failRoute(error, [whenError(CatalogFoodNotFoundError, 404)]);
    }
  },
);
