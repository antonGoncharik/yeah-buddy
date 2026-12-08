import type { NextResponse } from "next/server";
import { z } from "zod";

import { rateLimitUser } from "./rate-limit";
import { failRoute, jsonOk, parseJsonSchema, whenError } from "./respond";
import { sessionRoute } from "./session-route";

type IdContext = {
  params: Promise<{ id: string }>;
};

type SessionHandler = ReturnType<typeof sessionRoute>;

const claimBody = z.object({
  token: z.string().trim().min(1).max(80),
});

/** GET or POST that loads or creates a collection for the signed-in user. */
export function resourceCollectionRoute(options: {
  load: (userId: string) => Promise<unknown>;
  create: (userId: string) => Promise<unknown>;
  createErrors?: Array<(error: unknown) => NextResponse | null>;
}): {
  GET: SessionHandler;
  POST: SessionHandler;
} {
  return {
    GET: sessionRoute(async (session) =>
      jsonOk(await options.load(session.userId)),
    ),
    POST: sessionRoute(
      async (session) => jsonOk(await options.create(session.userId)),
      options.createErrors,
    ),
  };
}

/**
 * Session route for `/resource/[id]`. A bad id and a thrown not-found error
 * both answer 404 with that error's message.
 */
export function idResourceRoute(
  isId: (id: string) => boolean,
  notFound: new () => Error,
  run: (userId: string, id: string) => Promise<NextResponse>,
): SessionHandler {
  return sessionRoute(async (session, _request, context: IdContext) => {
    const { id } = await context.params;
    if (!isId(id)) {
      return failRoute(new notFound(), [whenError(notFound, 404)]);
    }

    try {
      return await run(session.userId, id);
    } catch (error) {
      return failRoute(error, [whenError(notFound, 404)]);
    }
  });
}

/** Claim a token link. Same rate limit, body, and 404/409 mapping for each kind. */
export function claimTokenRoute(options: {
  readToken: (token: string) => string | null;
  notFound: new () => Error;
  own: new () => Error;
  taken: new () => Error;
  claim: (userId: string, token: string) => Promise<unknown>;
  track: (userId: string) => Promise<void>;
}): SessionHandler {
  return sessionRoute(async (session, request) => {
    const limited = rateLimitUser(session.userId, "claim", 10, 60_000);
    if (limited) {
      return limited;
    }

    const parsed = await parseJsonSchema(
      request,
      claimBody,
      (data) => options.readToken(data.token) != null,
    );
    if (!parsed.ok) {
      return parsed.response;
    }

    const token = options.readToken(parsed.data.token);
    if (!token) {
      return failRoute(new options.notFound(), [
        whenError(options.notFound, 404),
      ]);
    }

    try {
      const grant = await options.claim(session.userId, token);
      await options.track(session.userId);
      return jsonOk(grant);
    } catch (error) {
      return failRoute(error, [
        whenError(options.notFound, 404),
        whenError(options.own, 409),
        whenError(options.taken, 409),
      ]);
    }
  });
}
