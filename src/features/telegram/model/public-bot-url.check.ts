import type { ServerEnv } from "@/shared/config";
import { getMiniAppUrl } from "./bot";
import { landingCtaPath, publicBotChatUrl } from "./public-bot-url";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

function env(patch: Partial<ServerEnv>): ServerEnv {
  return {
    SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_SERVICE_ROLE_KEY: "service-role",
    TELEGRAM_BOT_TOKEN: "telegram-token",
    TELEGRAM_WEBHOOK_SECRET: "webhook-secret",
    SESSION_SECRET: "session-secret-for-unit-checks-32b",
    ...patch,
  };
}

assertEqual(landingCtaPath("hero"), "/go?src=hero", "landing path");
assertEqual(
  getMiniAppUrl(env({ TELEGRAM_MINI_APP_URL: "https://app.example" })),
  "https://app.example",
  "https mini app stays",
);
assertEqual(
  getMiniAppUrl(env({ TELEGRAM_MINI_APP_URL: "http://app.example" })),
  null,
  "http mini app drops",
);
assertEqual(
  getMiniAppUrl(env({ NEXT_PUBLIC_APP_URL: "not a url" })),
  null,
  "a garbage app url drops",
);
assertEqual(getMiniAppUrl(env({})), null, "no app url");

assertEqual(
  publicBotChatUrl(env({ TELEGRAM_BOT_USERNAME: "@yeahbuddy" })),
  "https://t.me/yeahbuddy",
  "a username opens the bot chat",
);
assertEqual(
  publicBotChatUrl(
    env({
      TELEGRAM_BOT_USERNAME: "yeahbuddy",
      TELEGRAM_MINI_APP_URL: "https://app.example",
    }),
    "open",
  ),
  "https://t.me/yeahbuddy?start=open",
  "a start payload is added",
);
assertEqual(
  publicBotChatUrl(env({ TELEGRAM_MINI_APP_URL: "https://app.example" })),
  "https://app.example",
  "without a username the https app url stays",
);
assertEqual(
  publicBotChatUrl(env({ TELEGRAM_MINI_APP_URL: "http://app.example" })),
  null,
  "without a username an http app url drops",
);

console.log("public bot url ok");
