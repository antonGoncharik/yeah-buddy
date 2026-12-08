---
name: telegram-bot
description: >-
  Change the Yeah Buddy Telegram bot webhook, commands, and sends.
  Use when editing /api/telegram/webhook, bot.ts, bot-commands, start
  payloads, or a Bot API call outside the reminder cron.
---

# Telegram bot

## When to use

Webhook, commands, keyboards, or a send that is not the reminder cron. Reminder scheduling is `.agents/skills/telegram-reminders/SKILL.md`. Both paths share the send gate.

## Webhook

`POST /api/telegram/webhook` (`src/app/api/telegram/webhook/route.ts`), `nodejs`, `force-dynamic`.

1. Read `x-telegram-bot-api-secret-token`. If it is not `TELEGRAM_WEBHOOK_SECRET`, return 401 `{ ok: false }`. Compare the header you were given; do not log it.
2. After that check, return 200 `{ ok: true }` for bad JSON, a duplicate `update_id`, and a thrown handler. Telegram retries non-200 responses.
3. Dedup with `isDuplicateTelegramUpdate` / `rememberTelegramUpdate` (`src/shared/lib/telegram/update-dedup.ts`) before `createBot(env).handleUpdate`.
4. The route calls `createBot` from `@/features/telegram/index.server` (`src/features/telegram/model/bot.ts`). Commands are registered in `src/features/telegram/model/bot-commands.ts`.

## Sends

Wrap each Bot API call as `withTelegramSendSlot(() => withTelegramRetry(() => ...))`. The slot allows 5 in flight (`src/shared/lib/telegram/telegram-send-gate.ts`). The retry runs once: 429 waits `retry_after` capped at 30 seconds; 5xx waits 1 second. Other errors are not retried.

A permanent block (`isPermanentChatBlock` in `src/shared/lib/telegram/chat-block.ts`) is a 403 or 400 whose description matches the markers already listed there. Do not add a new marker without a failed send that the list missed.

Same-layer features reach the bot at `src/features/telegram/@x/<consumer>` (`@/features/telegram/@x/donate/index.server` exports `createBot`). `bot.ts` imports inbox and meal-chat the other way, through `@/features/inbox/@x/telegram/index.server` and `@/features/meal-chat/@x/telegram/index.server`. Do not import `bot.ts` from a widget or a screen.
