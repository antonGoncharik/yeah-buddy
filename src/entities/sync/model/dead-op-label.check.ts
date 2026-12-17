import { labelForDeadOp } from "./dead-op-label";

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  if (actual !== expected) {
    throw new Error(
      `${label}: got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`,
    );
  }
}

const urls = [
  "/api/meals/1/items",
  "/api/sessions/1/complete",
  "/api/days/1",
  "/api/foods/1",
  "/api/settings",
  "/api/not-a-screen",
];

for (const url of urls) {
  const label = labelForDeadOp({ url });
  assertEqual(label.includes("/api/"), false, `no path in ${url}`);
  assertEqual(label.includes(url), false, `label is not the url ${url}`);
}

assertEqual(labelForDeadOp({ url: "/api/days/9" }), "День", "day");
assertEqual(
  labelForDeadOp({ url: "/api/meals/1/plate" }),
  "Запись еды",
  "meal",
);
assertEqual(
  labelForDeadOp({ url: "/api/not-a-screen" }),
  "Запись на телефоне",
  "unknown stays plain",
);

console.log("dead op label ok");
