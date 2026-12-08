---

name: telegram-reminders
description: >-
Change Yeah Buddy Telegram reminders without breaking the cron, the send
gate, or the fail pause. Use when editing evening, midday, or scheduled
notices, reminder copy, sharding, CRON_SECRET, or Bot API sends.
---

# Telegram reminders

## When to use

Any edit to who gets a bot nudge, when it sends, or how the send is retried. Read `docs/architecture.md` (Reminders) first. The webhook and commands are `.agents/skills/telegram-bot/SKILL.md`.

## Path

Vercel cron hits `GET` and `POST` `/api/cron/reminders` (`src/app/api/cron/reminders/route.ts`). The route is `nodejs`, `force-dynamic`, `maxDuration` 60. `isCronAuthorized` (`src/entities/telegram/model/reminder-clock.ts`) requires `Authorization: Bearer <CRON_SECRET>` compared with `timingSafeEqual`. An empty `CRON_SECRET` returns false, so the route answers 401.

The handler calls `runRemindersCronAll` from `@/features/telegram/index.server`.

| Piece                                                         | File                                                                                      |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Cron entry                                                    | `src/app/api/cron/reminders/route.ts`                                                     |
| Evening and midday runs, claim/revert, sharding               | `src/features/telegram/model/reminder-run.ts`                                             |
| Morning session, weigh-in, streak, digest, quiet hours, pause | `src/features/telegram/model/reminder-schedule.ts` (`runScheduledNotices`)                |
| Timezone batch of day food, macros, sessions                  | `src/entities/telegram/model/reminder-evening-batch.ts`                                   |
| Copy                                                          | `src/entities/telegram/model/reminder-text.ts`, `reminder-midday.ts`, `reminder-recap.ts` |
| Send gate (5)                                                 | `src/shared/lib/telegram/telegram-send-gate.ts` (`withTelegramSendSlot`)                  |
| One retry on 429 or 5xx                                       | `src/shared/lib/telegram/telegram-retry.ts` (`withTelegramRetry`)                         |
| Bot API wrappers                                              | `src/features/telegram/model/bot.ts`                                                      |
| Five failures then off                                        | `src/entities/telegram/model/reminder-fail-count.ts`                                      |

`bot.ts` wraps each send as `withTelegramSendSlot(() => withTelegramRetry(() => ...))`. Keep that order. 429 waits `retry_after` seconds, capped at 30, then retries once. 5xx waits 1 second and retries once. Other errors are not retried.

## Who is due

Candidates are `user_settings` rows with `reminders_enabled`, `onboarding_completed_at` set, and an active `users` row. Default timezone is `Europe/Moscow` (`resolveTimeZone`). Evening and midday use the user's local clock. Sunday's evening message renders a JPEG with `renderShareCardJpeg` in-process. Do not point Telegram at `/api/share/card`.

`recordReminderSendFailure` increments `user_settings.reminder_fail_count`. At `REMINDER_FAIL_PAUSE_THRESHOLD` (5) it calls `disableReminders`. A successful send resets the count. A blocked chat records `reminder_blocked`.

`runScheduledNotices` runs once per cron invocation: after all `REMINDER_SHARD_TOTAL` shards, or only when an explicit `?shard=` index is 0. Do not run it inside every shard.

## Shards

- Query `?shard=<index>&shards=<total>` with `total >= 2` and `index` in range (`parseReminderCronShard` in `src/features/telegram/model/reminders.ts`). Anything else is "no explicit shard".
- `REMINDER_SHARD_TOTAL` of 1–8 (`reminderShardTotalFromEnv`) runs every shard inside one invocation. Other values act as 1.
- Membership is `candidateInShard` in `reminder-run.ts` (hash of `user_id` mod total). Keep that function as the only split.

`vercel.json` schedules `/api/cron/reminders` at minute 0 of every hour (24 entries) plus `/api/cron/author-digest` at `0 9 * * 1`. `src/features/telegram/model/reminders.check.ts` asserts `crons.length === 25` and that each hourly path is `/api/cron/reminders`. Change the file and the check together.

The SQL function `reminder_evening_facts` (`supabase/migrations/0062_reminder_facts_rpc.sql`) is a dashboard mirror. The sender uses `loadEveningReminderFactsBatch`.

## Checks

Extend the colocated file instead of adding a new runner:

- `src/features/telegram/model/reminders.check.ts`
- `src/features/telegram/model/reminder-schedule.check.ts`
- `src/entities/telegram/model/reminder-midday.check.ts`
- `src/shared/lib/telegram/telegram-send-gate.check.ts`

Assert local time and copy with the existing `assertEqual` helper. Then `npm test`.
