import {
  dismissProgramEditableHint,
  isProgramEditableHintPending,
  markProgramEditableHintPending,
  PROGRAM_EDITABLE_HINT_KEY,
} from "./program-editable-hint";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const memory = new Map<string, string>();
const storage = {
  getItem(key: string) {
    return memory.get(key) ?? null;
  },
  setItem(key: string, value: string) {
    memory.set(key, value);
  },
  removeItem(key: string) {
    memory.delete(key);
  },
};

const throwing = {
  getItem() {
    throw new Error("blocked");
  },
  setItem() {
    throw new Error("blocked");
  },
  removeItem() {
    throw new Error("blocked");
  },
};

function withStorage(value: object | undefined, run: () => void) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  if (value) {
    Object.defineProperty(globalThis, "localStorage", {
      value,
      configurable: true,
    });
  } else {
    Reflect.deleteProperty(globalThis, "localStorage");
  }
  try {
    run();
  } finally {
    if (previous) {
      Object.defineProperty(globalThis, "localStorage", previous);
    } else {
      Reflect.deleteProperty(globalThis, "localStorage");
    }
  }
}

withStorage(undefined, () => {
  assertEqual(
    isProgramEditableHintPending(),
    false,
    "no storage is not pending",
  );
  markProgramEditableHintPending();
  dismissProgramEditableHint();
});

withStorage(storage, () => {
  assertEqual(
    isProgramEditableHintPending(),
    false,
    "empty storage is not pending",
  );
  markProgramEditableHintPending();
  assertEqual(
    memory.get(PROGRAM_EDITABLE_HINT_KEY),
    "pending",
    "mark writes pending",
  );
  assertEqual(isProgramEditableHintPending(), true, "pending is visible");
  dismissProgramEditableHint();
  assertEqual(
    memory.has(PROGRAM_EDITABLE_HINT_KEY),
    false,
    "dismiss clears the key",
  );
  assertEqual(
    isProgramEditableHintPending(),
    false,
    "dismissed is not pending",
  );
});

withStorage(throwing, () => {
  assertEqual(
    isProgramEditableHintPending(),
    false,
    "a thrown read is not pending",
  );
  markProgramEditableHintPending();
  dismissProgramEditableHint();
});

console.log("program hint ok");
