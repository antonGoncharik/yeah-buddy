<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Yeah Buddy

Telegram Mini App: a food diary and a gym log in one Next.js App Router app (UI, HTTP API, and bot). Product behavior is in `README.md`.

Stack: Next.js 16, React 19, TypeScript (`strict`), Tailwind, Biome, Steiger. Postgres is Supabase, reached only with the service role. Tests are colocated `src/**/*.check.ts` files, not a Jest or Vitest suite.

## Layout

| Path                                                        | What belongs there                                                                   |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `src/app`                                                   | App Router pages and route handlers. Steiger ignores this tree.                      |
| `src/_pages`                                                | Screens. The underscore keeps Next from treating the folder as the Pages Router.     |
| `src/_app`                                                  | Shell: nav, Telegram boot, outbox sync.                                              |
| `src/widgets`, `src/features`, `src/entities`, `src/shared` | FSD layers, top to bottom after the screens.                                         |
| `supabase/migrations`                                       | Numbered SQL, applied in filename order.                                             |
| `.agents/skills/<name>/SKILL.md`                            | `fsd-layers`, `telegram-bot`, `telegram-reminders`, `supabase-migrations`, `verify`. |

Imports use `@/*` → `src/*`. A route file such as `src/app/(app)/today/page.tsx` renders a screen from `@/_pages/...`. It does not own the screen.

## How to work

Change only the code the task needs. Do not reformat, rename, or restructure a neighbor. Do not add a dependency, abstraction, or file for a later task.

Before committing `.ts`, `.tsx`, or a config that Biome, Steiger, or `tsc` reads, run `npm run verify` and leave it green. Markdown-only edits do not need it. The steps are in `.agents/skills/verify/SKILL.md`. Vercel builds with `npm run verify && npm run build`.

## Rules

1. Before editing Next.js APIs, read the matching page under `node_modules/next/dist/docs/`. This app is Next 16.
2. Import only from a lower layer or from the same slice. Another slice on the same layer is reached through its `@x` public entry. Steiger is `npm run lint:fsd`. Follow `.agents/skills/fsd-layers/SKILL.md`.
3. Authenticated route handlers use `sessionRoute` from `@/shared/api/index.server`. A missing session is 401.
4. Database access is `createSupabaseServerClient()` from `@/shared/lib/supabase/index.server` (service role). `src/shared/lib/supabase/index.ts` is empty on purpose. Do not add a browser Supabase client. Schema changes are a new file under `supabase/migrations/`. Follow `.agents/skills/supabase-migrations/SKILL.md`.
5. The bot webhook is `POST /api/telegram/webhook`. Reminders are `GET` and `POST` `/api/cron/reminders`. Bot API sends go through `withTelegramSendSlot` (5 in flight) and `withTelegramRetry` (one retry on 429 or 5xx). Follow `.agents/skills/telegram-bot/SKILL.md` and `.agents/skills/telegram-reminders/SKILL.md`.
6. A behavior change gets a colocated `*.check.ts` with top-level asserts. `npm test` (`tsx scripts/run-checks.ts`) imports every `src/**/*.check.ts`.
7. User-facing copy is Russian. `SUPABASE_SERVICE_ROLE_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `SESSION_SECRET`, `CRON_SECRET`, and the Gemini keys stay on the server and out of git.

## Commands

- `npm run dev` — local app
- `npm run verify` — lint, FSD, checks, types; run before a code commit
- `npm test` — `src/**/*.check.ts` only
- `npm run lint` — `biome check`; `npm run format` rewrites
- `npm run lint:fsd` — `steiger ./src`
- `npm run e2e` — Playwright; `npm run e2e:smoke` is `e2e/smoke.spec.ts`

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
