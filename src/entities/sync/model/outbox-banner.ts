import { deadOutboxCount, listOutbox } from "@/shared/api";
import {
  OUTBOX_FAILED,
  OUTBOX_SENDING,
  OUTBOX_SENT,
  OUTBOX_WAIT_NETWORK,
} from "@/shared/lib/core";

export type OutboxBannerPhase =
  "hidden" | "offline" | "sending" | "sent" | "failed";

export function deriveOutboxBanner(input: {
  pending: number;
  dead: number;
  online: boolean;
  sending: boolean;
  backoff: boolean;
  blocked: boolean;
  sent: boolean;
}): OutboxBannerPhase {
  if (input.sending && input.pending > 0) {
    return "sending";
  }
  if (input.pending > 0 && !input.online) {
    return "offline";
  }
  if (input.pending > 0 && (input.backoff || input.blocked)) {
    return "failed";
  }
  if (input.pending > 0) {
    return "sending";
  }
  if (input.sent && input.dead === 0) {
    return "sent";
  }
  if (input.dead > 0) {
    return "failed";
  }
  return "hidden";
}

export function outboxBannerQueueKey(pending: number, dead: number): string {
  return `${pending}:${dead}`;
}

export function outboxBannerShowsRetry(phase: OutboxBannerPhase): boolean {
  return phase === "offline" || phase === "failed";
}

export function outboxBannerVisible(input: {
  phase: OutboxBannerPhase;
  dismissed: boolean;
}): boolean {
  if (input.phase === "hidden") {
    return false;
  }
  if (input.phase === "sending" || input.phase === "sent") {
    return true;
  }
  return !input.dismissed;
}

export function outboxBannerCopy(
  phase: Exclude<OutboxBannerPhase, "hidden">,
): string {
  switch (phase) {
    case "offline":
      return OUTBOX_WAIT_NETWORK;
    case "sending":
      return OUTBOX_SENDING;
    case "sent":
      return OUTBOX_SENT;
    case "failed":
      return OUTBOX_FAILED;
  }
}

const SENT_HOLD_MS = 1_600;

interface Flight {
  sending: boolean;
  backoff: boolean;
  blocked: boolean;
}

let flight: Flight = { sending: false, backoff: false, blocked: false };
let sentUntil = 0;
let sentTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

export function setOutboxFlight(next: Flight): void {
  flight = next;
  if (next.sending) {
    sentUntil = 0;
  }
  publish();
}

export function holdOutboxSent(): void {
  flight = { sending: false, backoff: false, blocked: false };
  sentUntil = Date.now() + SENT_HOLD_MS;
  publish();
  if (sentTimer) {
    clearTimeout(sentTimer);
  }
  sentTimer = setTimeout(() => {
    sentUntil = 0;
    sentTimer = null;
    publish();
  }, SENT_HOLD_MS);
}

export function readOutboxBanner(): OutboxBannerPhase {
  const online = typeof navigator === "undefined" ? true : navigator.onLine;
  return deriveOutboxBanner({
    pending: listOutbox().length,
    dead: deadOutboxCount(),
    online,
    sending: flight.sending,
    backoff: flight.backoff,
    blocked: flight.blocked,
    sent: Date.now() < sentUntil,
  });
}

export function subscribeOutboxBanner(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function publish(): void {
  for (const listener of listeners) {
    listener();
  }
}
