# Client and server architecture

Yeah Buddy is a Telegram Mini App (Next.js App Router) with a cookie session, a cached app shell, and a client-side offline layer.

## Layers

Feature-Sliced Design lives next to the App Router. `src/app` stays the route tree and is ignored by the architecture linter. The other layers, from the top down, are `src/_pages` (screens), `src/_app` (shell), `src/widgets`, `src/features`, `src/entities`, and `src/shared`. A file imports only from layers below it, or from its own slice. Slices on the same layer reach each other through a public `@x` entry, not through each other's internals. `src/_pages` and `src/_app` are prefixed so Next.js does not treat them as the Pages Router.

## Auth and session

- `POST /api/auth/telegram` validates Telegram `initData`, upserts `users`, and sets an HTTP-only session cookie (signed with `SESSION_SECRET`). Inside Telegram this path is unchanged.
- Outside Telegram, `POST /api/auth/telegram-login` checks the Login Widget payload. The hash is HMAC-SHA256 over the sorted fields, with SHA256 of the bot token as the key. It upserts the same `users` row by `telegram_id` and sets the same cookie. BotFather `/setdomain` has to be the site host (`NEXT_PUBLIC_APP_URL`).
- A passkey is a WebAuthn credential on `passkey_credentials`, tied to that user. Register it from Settings while signed in. Sign-in sets the same cookie for that same user. The relying party id is the site hostname, including `localhost`.
- `GET /api/auth/session` reads the cookie so a normal browser can enter without `initData`.
- Dev builds may use `POST /api/auth/dev` when Telegram is unavailable.
- API routes use `sessionRoute` / server helpers; unauthenticated requests get 401.

## Offline shell

- `GET /sw.js` is a service worker. On install it caches `/today`, `/workouts`, `/settings`, and the `/_next/static` files those documents reference, so a cold open still paints with no network.
- Navigation is network-first, then that cache. Hashed static files are cache-first.
- `/api/*` is not intercepted. The outbox still queues food logs, day opens, and session finishes. A plate photo still needs the network.

## Client data loading

- Screens load JSON from `/api/*` via `cachedGet` (`src/shared/api/api-cache.ts`).
- Cache keys include the authenticated `user_id` from `ensureCacheOwner` after login so accounts do not share entries.
- Stale-while-revalidate: cached data renders immediately; network refresh updates state in the background.

## Offline outbox

- Mutations enqueue `OutboxOp` records (`src/shared/api/outbox.ts`) and flush through `flushOutbox` (`src/entities/sync/model/outbox-flush.ts`) after auth and on reconnect.
- Failed syncs emit `sync_failed` analytics and Sentry warnings (`reportOutboxSyncFailed`).
- Optimistic UI uses temp ids (`isTempId`) until the server returns real rows.

## Reminders (server)

- Vercel cron hits `/api/cron/reminders` hourly with `Authorization: Bearer CRON_SECRET`.
- Optional sharding: `?shard=0&shards=4` splits candidates by `user_id` hash, or set `REMINDER_SHARD_TOTAL=4` to run all shards in one cron invocation.
- Telegram sends go through a process-wide concurrency gate (5) and `withTelegramRetry` (429 + 5xx once). `reminder_fail_count` on `user_settings` pauses after 5 consecutive failures.
- Candidates: `user_settings` with `reminders_enabled`, `onboarding_completed_at` set, active Telegram user.
- Evening facts for a timezone batch-load day food, macros, and sessions before per-user send (`reminder-evening-batch.ts`); SQL helper `reminder_evening_facts` mirrors a subset for dashboards.
- Sunday photo cards render JPEG in-process (`renderShareCardJpeg`) instead of Telegram fetching `/api/share/card`.
- Timezone bucketing selects who is due for evening or midday messages; delivery uses the bot API with block detection (`reminder_blocked`).

## Share packs

- `pack_applications` records `(user_id, pack_token)` so repeat apply is idempotent.

## AI quotas

- Server routes (`/api/ai/*`) call `takeAiSlot` / `refundAiSlot` (`src/entities/ai/model/quota.ts`) backed by `ai_usage` rows.
- Quota exhaustion returns a typed `ReviewError` with code `QUOTA`; analytics records `ai_request` and `ai_failed` / `ai_empty`.

## Product analytics

- Server writes `product_events` via `trackEvent`; client posts allowlisted events to `POST /api/events` (rate limited per user).
- SQL views in migrations `0053`, `0059` power retention and feature dashboards in Supabase.

## Health

- `GET /api/health` returns `{ ok: true }` when the database is reachable (no secrets in the response).
