import {
  deriveOutboxBanner,
  outboxBannerCopy,
  outboxBannerQueueKey,
  outboxBannerShowsRetry,
  outboxBannerVisible,
} from "./outbox-banner";

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  if (actual !== expected) {
    throw new Error(
      `${label}: got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`,
    );
  }
}

const idle = {
  pending: 0,
  dead: 0,
  online: true,
  sending: false,
  backoff: false,
  blocked: false,
  sent: false,
};

assertEqual(deriveOutboxBanner(idle), "hidden", "nothing queued");
assertEqual(
  deriveOutboxBanner({ ...idle, pending: 1, online: false }),
  "offline",
  "waiting for network",
);
assertEqual(
  deriveOutboxBanner({ ...idle, pending: 1, sending: true }),
  "sending",
  "flush in flight",
);
assertEqual(
  deriveOutboxBanner({ ...idle, pending: 1 }),
  "sending",
  "online queue is on its way",
);
assertEqual(
  deriveOutboxBanner({ ...idle, pending: 1, backoff: true }),
  "failed",
  "retry pause keeps the record on the phone",
);
assertEqual(
  deriveOutboxBanner({ ...idle, pending: 1, blocked: true }),
  "failed",
  "auth block is not a network wait",
);
assertEqual(
  deriveOutboxBanner({ ...idle, sent: true }),
  "sent",
  "successful flush",
);
assertEqual(
  deriveOutboxBanner({ ...idle, dead: 1, sent: true }),
  "failed",
  "a dead letter is not sent",
);
assertEqual(
  deriveOutboxBanner({ ...idle, dead: 1 }),
  "failed",
  "dead letter stays on the phone",
);
assertEqual(
  outboxBannerCopy("offline"),
  "Нет сети, запись ждёт на телефоне.",
  "offline copy",
);
assertEqual(
  outboxBannerCopy("sending"),
  "Отправляю с телефона…",
  "sending copy",
);
assertEqual(outboxBannerCopy("sent"), "Ушло на сервер.", "sent copy");
assertEqual(
  outboxBannerCopy("failed"),
  "Не ушло. Запись всё ещё на телефоне.",
  "failed copy",
);
assertEqual(outboxBannerQueueKey(1, 2), "1:2", "queue key");
assertEqual(outboxBannerShowsRetry("offline"), true, "offline can retry");
assertEqual(outboxBannerShowsRetry("failed"), true, "a failed send can retry");
assertEqual(outboxBannerShowsRetry("sending"), false, "sending is not a retry");
assertEqual(
  outboxBannerVisible({ phase: "failed", dismissed: true }),
  false,
  "dismiss hides a failed send",
);
assertEqual(
  outboxBannerVisible({ phase: "sent", dismissed: true }),
  true,
  "success still shows",
);
assertEqual(
  outboxBannerVisible({ phase: "offline", dismissed: false }),
  true,
  "an open failure stays",
);

console.log("outbox banner ok");
