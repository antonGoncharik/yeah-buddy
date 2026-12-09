import type { ErrorEvent, EventHint } from "@sentry/core";

import { baseSentryInitOptions } from "./sentry-options";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const off = baseSentryInitOptions(undefined);
assertEqual(off.enabled, false, "sentry stays off without a dsn");
assertEqual(off.tracesSampleRate, 0, "traces off outside production");

const on = baseSentryInitOptions("https://example.ingest.sentry.io/1");
assertEqual(on.enabled, true, "dsn enables sentry");
const event = {
  request: {
    cookies: { session: "secret" },
    headers: {
      authorization: "Bearer secret",
      accept: "application/json",
    },
  },
} as unknown as ErrorEvent;
const result = on.beforeSend?.(event, {} as EventHint);
if (
  result == null ||
  typeof (result as { then?: unknown }).then === "function"
) {
  throw new Error("beforeSend dropped a normal event");
}
const sent = result as ErrorEvent;
assertEqual(sent.request?.cookies, undefined, "cookies stripped");
assertEqual(
  sent.request?.headers,
  { accept: "application/json" },
  "authorization stripped",
);
