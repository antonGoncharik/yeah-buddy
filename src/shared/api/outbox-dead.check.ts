const DEAD_KEY = "yb.v1:outbox:dead";
const memory = new Map<string, string>();

function installStorage(seed: Record<string, string>) {
  memory.clear();
  for (const [key, value] of Object.entries(seed)) {
    memory.set(key, value);
  }
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => {
        memory.set(key, value);
      },
      removeItem: (key: string) => {
        memory.delete(key);
      },
      clear: () => {
        memory.clear();
      },
      key: () => null,
      get length() {
        return memory.size;
      },
    },
  });
}

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

installStorage({
  [DEAD_KEY]: JSON.stringify([
    {
      id: "dead-1",
      at: 1,
      failedAt: 2,
      message: "Проверь поля.",
      status: 400,
      method: "POST",
      url: "/api/days",
      body: { date: "2026-09-11" },
      cacheUrls: ["/api/days", ""],
      clientIds: ["temp:day:1", ""],
    },
    { id: 1 },
    {
      id: "get",
      at: 1,
      failedAt: 2,
      message: "no",
      status: null,
      method: "GET",
      url: "/api/days",
      cacheUrls: [],
    },
  ]),
});

async function loadFreshDead() {
  const specifier = "./outbox-dead?check=1";
  return (await import(specifier)) as typeof import("./outbox-dead");
}

export default (async () => {
  const dead = await loadFreshDead();
  const outbox = await import("./outbox");
  outbox.clearOutbox();
  try {
    const stored = dead.listDeadOutbox();
    assertEqual(stored.length, 1, "drops invalid dead rows");
    assertEqual(stored[0]?.cacheUrls, ["/api/days"], "blank cache urls drop");
    assertEqual(stored[0]?.clientIds, ["temp:day:1"], "blank client ids drop");
    assertEqual(dead.deadOutboxCount(), 1, "count");

    const heard: number[] = [];
    const stop = dead.subscribeDeadOutbox((ops) => {
      heard.push(ops.length);
    });
    dead.appendDeadOutbox(
      {
        id: "live",
        at: 3,
        method: "PATCH",
        url: "/api/days/1",
        body: null,
        cacheUrls: [],
      },
      { status: null, message: "нет сети" },
    );
    assertEqual(dead.deadOutboxCount(), 2, "append");
    assertEqual(heard.at(-1), 2, "listener");
    stop();

    assertEqual(dead.retryDeadOutbox("missing"), false, "missing retry");
    assertEqual(dead.retryDeadOutbox("dead-1"), true, "retry one");
    assertEqual(outbox.listOutbox().length, 1, "retry returns to the outbox");
    assertEqual(outbox.listOutbox()[0]?.url, "/api/days", "retried url");
    assertEqual(dead.deadOutboxCount(), 1, "retried row leaves the dead list");

    assertEqual(dead.retryAllDeadOutbox(), 1, "retry the rest");
    assertEqual(dead.deadOutboxCount(), 0, "dead list empty");
    assertEqual(outbox.listOutbox().length, 2, "both ops queued");
    assertEqual(dead.retryAllDeadOutbox(), 0, "nothing left");

    dead.appendDeadOutbox(
      {
        id: "gone",
        at: 4,
        method: "DELETE",
        url: "/api/sets/1",
        body: null,
        cacheUrls: [],
      },
      { status: 500, message: "down" },
    );
    dead.removeDeadOutbox("gone");
    assertEqual(dead.listDeadOutbox(), [], "remove");
    assertEqual(memory.has(DEAD_KEY), false, "empty dead list leaves storage");
    assertEqual(
      dead.PROTECTED_STORAGE_KEYS.has(DEAD_KEY),
      true,
      "dead outbox is protected",
    );
  } finally {
    const dead = await loadFreshDead();
    const outbox = await import("./outbox");
    dead.clearDeadOutbox();
    outbox.clearOutbox();
    Reflect.deleteProperty(globalThis, "localStorage");
  }
})();
