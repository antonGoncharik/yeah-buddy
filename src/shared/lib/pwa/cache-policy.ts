export const SHELL_CACHE_RULES = {
  cacheName: "yb-shell-v1",
  cachePrefix: "yb-shell-",
  shellPaths: ["/today", "/workouts", "/settings"],
  assets: [
    "/icons/icon-192.png",
    "/icons/icon-512.png",
    "/icons/icon-192-maskable.png",
    "/icons/icon-512-maskable.png",
    "/favicon.ico",
    "/apple-touch-icon.png",
    "/manifest.webmanifest",
  ],
  cacheFirstPrefixes: ["/_next/static/", "/icons/"],
  staleExact: [
    "/favicon.ico",
    "/apple-touch-icon.png",
    "/manifest.webmanifest",
  ],
  bypassPrefixes: ["/api/"],
} as const;

const WORKER_BODY = `
function action(method, pathname, mode, rsc, sameOrigin) {
  if (!sameOrigin || method !== "GET") return "bypass";
  if (pathname === "/sw.js") return "bypass";
  for (let index = 0; index < RULES.bypassPrefixes.length; index += 1) {
    if (pathname.startsWith(RULES.bypassPrefixes[index])) return "bypass";
  }
  for (let index = 0; index < RULES.cacheFirstPrefixes.length; index += 1) {
    if (pathname.startsWith(RULES.cacheFirstPrefixes[index])) return "cache-first";
  }
  if (RULES.staleExact.indexOf(pathname) !== -1) return "stale-revalidate";
  if (mode === "navigate" || rsc) return "network-first";
  return "bypass";
}

async function putSafe(cache, key, response) {
  if (!response || !response.ok) return;
  try {
    if (response.redirected) {
      const blob = await response.blob();
      await cache.put(
        key,
        new Response(blob, {
          status: response.status,
          statusText: response.statusText,
          headers: response.headers,
        }),
      );
      return;
    }
    await cache.put(key, response);
  } catch (error) {
    // quota, a redirected body, or storage that refuses the write
  }
}

function assetUrls(html) {
  const found = new Set();
  const pattern = /\\/_next\\/static\\/[A-Za-z0-9._~/-]+/g;
  let match = pattern.exec(html);
  while (match) {
    const url = match[0];
    if (!url.endsWith(".map")) found.add(url);
    if (found.size >= 80) break;
    match = pattern.exec(html);
  }
  return Array.from(found);
}

async function storeShell(cache, path) {
  const response = await fetch(path, { credentials: "same-origin" });
  if (!response.ok) return;
  const html = await response.clone().text();
  await putSafe(cache, path, response.clone());
  const urls = assetUrls(html);
  await Promise.all(
    urls.map(async (url) => {
      try {
        const asset = await fetch(url, { credentials: "same-origin" });
        if (asset.ok) await putSafe(cache, url, asset);
      } catch (error) {
        // one missing chunk should not drop the document
      }
    }),
  );
}

async function precache() {
  const cache = await caches.open(RULES.cacheName);
  const paths = RULES.shellPaths.concat(RULES.assets);
  await Promise.all(
    paths.map(async (path) => {
      try {
        if (RULES.shellPaths.indexOf(path) !== -1) {
          await storeShell(cache, path);
          return;
        }
        const response = await fetch(path, { credentials: "same-origin" });
        if (response.ok) await putSafe(cache, path, response);
      } catch (error) {
        // an offline update keeps the previous shell
      }
    }),
  );
}

async function matchAny(key) {
  const current = await caches.open(RULES.cacheName);
  const hit = await current.match(key);
  if (hit) return hit;
  const names = await caches.keys();
  for (let index = 0; index < names.length; index += 1) {
    const name = names[index];
    if (name === RULES.cacheName || !name.startsWith(RULES.cachePrefix)) continue;
    const older = await caches.open(name);
    const match = await older.match(key);
    if (match) return match;
  }
  return undefined;
}

function requestKey(request) {
  const url = new URL(request.url);
  if (
    request.mode === "navigate" &&
    RULES.shellPaths.indexOf(url.pathname) !== -1
  ) {
    return url.pathname;
  }
  return request;
}

async function cacheFirst(request) {
  const cached = await matchAny(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(RULES.cacheName);
    await putSafe(cache, request, response.clone());
  }
  return response;
}

async function staleRevalidate(request) {
  const cache = await caches.open(RULES.cacheName);
  const cached = (await matchAny(request)) || (await cache.match(request));
  const fresh = fetch(request)
    .then((response) => {
      if (response.ok) {
        void putSafe(cache, request, response.clone());
      }
      return response;
    })
    .catch(() => undefined);
  if (cached) {
    void fresh;
    return cached;
  }
  const response = await fresh;
  if (response) return response;
  return new Response("", { status: 504 });
}

async function networkFirst(request) {
  const cache = await caches.open(RULES.cacheName);
  const key = requestKey(request);
  try {
    const response = await fetch(request);
    if (response.ok) {
      await putSafe(cache, key, response.clone());
      if (request.mode === "navigate") {
        const path = new URL(request.url).pathname;
        if (RULES.shellPaths.indexOf(path) !== -1) {
          const html = await response.clone().text();
          const urls = assetUrls(html);
          await Promise.all(
            urls.map(async (url) => {
              try {
                const asset = await fetch(url, { credentials: "same-origin" });
                if (asset.ok) await putSafe(cache, url, asset);
              } catch (error) {
                // the document still opens if a chunk is already cached
              }
            }),
          );
        }
      }
    }
    return response;
  } catch (error) {
    const cached = await matchAny(key);
    if (cached) return cached;
    if (request.mode === "navigate") {
      const shell = await matchAny("/today");
      if (shell) return shell;
    }
    return new Response("Нет сети.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

async function trimCaches() {
  const current = await caches.open(RULES.cacheName);
  const shell = await current.match("/today");
  if (!shell) return;
  const names = await caches.keys();
  await Promise.all(
    names
      .filter((name) => name.startsWith(RULES.cachePrefix) && name !== RULES.cacheName)
      .map((name) => caches.delete(name)),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(trimCaches().then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  let url;
  try {
    url = new URL(request.url);
  } catch (error) {
    return;
  }
  const decision = action(
    request.method,
    url.pathname,
    request.mode,
    request.headers.get("RSC") === "1" || url.searchParams.has("_rsc"),
    url.origin === self.location.origin,
  );
  if (decision === "bypass") return;
  if (decision === "cache-first") {
    event.respondWith(cacheFirst(request));
    return;
  }
  if (decision === "stale-revalidate") {
    event.respondWith(staleRevalidate(request));
    return;
  }
  event.respondWith(networkFirst(request));
});
`;

export function serviceWorkerSource(): string {
  return `const RULES = ${JSON.stringify(SHELL_CACHE_RULES)};${WORKER_BODY}`;
}
