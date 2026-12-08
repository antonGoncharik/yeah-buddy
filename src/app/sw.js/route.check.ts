import { GET } from "./route";

function assert(condition: boolean, label: string) {
  if (!condition) {
    throw new Error(label);
  }
}

export default (async () => {
  const response = GET();
  assert(response.status === 200, "service worker ok");
  assert(
    response.headers.get("content-type") ===
      "application/javascript; charset=utf-8",
    "service worker content type",
  );
  assert(
    response.headers.get("cache-control") ===
      "no-cache, no-store, must-revalidate",
    "service worker is not cached",
  );
  assert(response.headers.get("service-worker-allowed") === "/", "scope");
  const source = await response.text();
  assert(source.includes('"/api/"'), "api stays uncached");
  assert(source.includes("cache-first"), "static assets are cache-first");
  assert(source.includes("network-first"), "navigations are network-first");
})();
