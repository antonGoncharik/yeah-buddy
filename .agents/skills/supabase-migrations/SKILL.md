---
name: supabase-migrations
description: >-
  Add a Yeah Buddy Postgres migration under supabase/migrations.
  Use when changing tables, columns, indexes, RLS, functions, or views,
  or when a reminder or analytics query needs a new column.
---

# Supabase migrations

## When to use

Any schema change. There is no migration command in `package.json` and no `supabase/config.toml`. The history is the files in `supabase/migrations/`, applied in filename order.

## Steps

1. Add the next file. Names are `NNNN_snake_name.sql` (four digits). The latest is `0071_passkey_credentials.sql`, so the next file is `0072_...`. Do not edit or renumber a file that is already in the tree.
2. Keep the SQL idempotent: `create table if not exists`, `add column if not exists`, `create index if not exists`, `create or replace function`.
3. On a new table, `alter table public.<name> enable row level security`. The browser never holds a Supabase key. Server code uses `createSupabaseServerClient()` from `@/shared/lib/supabase/index.server`, which is the service role and bypasses RLS. Leave `src/shared/lib/supabase/index.ts` empty.
4. Still filter by `user_id` in the query. RLS is the backstop for a leaked anon key, not the filter the route uses.
5. Match the comment language of the neighboring file (Russian or English). State why the column exists in one line.
6. Apply that file on the Supabase project after the ones before it (SQL editor or the Supabase CLI). Do not add a runner script unless asked.
7. If a dashboard needs facts the app already loads in TypeScript, add a SQL function as a mirror. `reminder_evening_facts` in `0062_reminder_facts_rpc.sql` is that pattern. The cron keeps using `loadEveningReminderFactsBatch`.

## Reminder columns

They live on `public.user_settings`. Read these before altering them:

- `0015_reminders.sql` — `reminders_enabled`, `timezone`, `reminded_on`
- `0041_midday_reminder.sql` — `midday_reminded_on`
- `0063_reminder_fail_count.sql` — `reminder_fail_count`
- `0066_reminder_log.sql` — quiet hours
- `0067_notice_toggles.sql` — per-notice flags
- `0068_pause.sql` — `pause_from`, `pause_until`

`passkey_credentials` (`0071_passkey_credentials.sql`) is the shape to copy for a new server-only table: checks on text length, `user_id` cascade, index, RLS enabled, no client policy.
