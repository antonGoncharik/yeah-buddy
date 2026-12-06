import { runInNewContext } from "node:vm";

import { serviceWorkerSource } from "./cache-policy";

type Decision = "bypass" | "cache-first" | "network-first" | "stale-revalidate";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const source = serviceWorkerSource();
const context: {
  action?: (
    method: string,
    pathname: string,
    mode: string,
    rsc: boolean,
    sameOrigin: boolean,
  ) => Decision;
  assetUrls?: (html: string) => string[];
  self: { addEventListener: () => void; location: { origin: string } };
} = {
  self: {
    addEventListener() {},
    location: { origin: "https://yeah.example" },
  },
};

runInNewContext(source, context);
if (
  typeof context.action !== "function" ||
  typeof context.assetUrls !== "function"
) {
  throw new Error("service worker did not expose action and assetUrls");
}

const action = context.action;
const cases: Array<[string, Decision, Parameters<typeof action>]> = [
  [
    "plate post stays on the network",
    "bypass",
    ["POST", "/api/ai/plate", "cors", false, true],
  ],
  [
    "plate get is not cached",
    "bypass",
    ["GET", "/api/ai/plate", "cors", false, true],
  ],
  [
    "food log api stays on the network",
    "bypass",
    ["POST", "/api/days/1/items", "cors", false, true],
  ],
  [
    "session finish stays on the network",
    "bypass",
    ["POST", "/api/sessions/1/complete", "cors", false, true],
  ],
  [
    "worker script is not cached as a document",
    "bypass",
    ["GET", "/sw.js", "same-origin", false, true],
  ],
  [
    "other origins are ignored",
    "bypass",
    ["GET", "/today", "navigate", false, false],
  ],
  [
    "static chunks are cache-first",
    "cache-first",
    ["GET", "/_next/static/chunks/app.js", "script", false, true],
  ],
  [
    "icons are cache-first",
    "cache-first",
    ["GET", "/icons/icon-192.png", "image", false, true],
  ],
  [
    "favicon is stale-revalidate",
    "stale-revalidate",
    ["GET", "/favicon.ico", "image", false, true],
  ],
  [
    "today navigation is network-first",
    "network-first",
    ["GET", "/today", "navigate", false, true],
  ],
  [
    "workouts navigation is network-first",
    "network-first",
    ["GET", "/workouts", "navigate", false, true],
  ],
  [
    "rsc payload is network-first",
    "network-first",
    ["GET", "/settings", "cors", true, true],
  ],
  ["unknown get is left alone", "bypass", ["GET", "/go", "cors", false, true]],
];

for (const [label, expected, args] of cases) {
  assertEqual(action(...args), expected, label);
}

assertEqual(
  context.assetUrls(
    '<script src="/_next/static/chunks/app-abc.js"></script><link href="/_next/static/chunks/app-abc.css"/>',
  ),
  ["/_next/static/chunks/app-abc.js", "/_next/static/chunks/app-abc.css"],
  "shell html points at static files",
);

assertEqual(source.includes('"/api/"'), true, "api prefix is in the worker");
assertEqual(
  source.includes("yb-shell-v1"),
  true,
  "cache name is in the worker",
);

console.log("cache-policy ok");
