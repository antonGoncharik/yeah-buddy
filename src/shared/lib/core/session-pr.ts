type SessionPrNotifier = (
  userId: string,
  detail: unknown,
  date: string,
) => Promise<void>;

let notifier: SessionPrNotifier | null = null;

export function setSessionPrNotifier(next: SessionPrNotifier): void {
  notifier = next;
}

export async function runSessionPrNotifier(
  userId: string,
  detail: unknown,
  date: string,
): Promise<void> {
  if (!notifier) {
    return;
  }
  await notifier(userId, detail, date);
}
