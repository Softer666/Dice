const CACHE_NAME = "kosci-sacoola-pwa-v8";

const STATIC_ASSETS = [
  "/",
  "/index.html",
  "/styles.css",
  "/app.js",
  "/icon.svg",
  "/icon-192.png",
  "/icon-512.png",
  "/manifest.webmanifest",
  "/dist/src/index.js",
  "/dist/src/categories.js",
  "/dist/src/dice.js",
  "/dist/src/game.js",
  "/dist/src/scoring.js",
  "/dist/src/types.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  if (new URL(event.request.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    const requestUrl = new URL(event.request.url);
    const networkFirst =
      requestUrl.pathname === "/" ||
      requestUrl.pathname.endsWith(".js") ||
      requestUrl.pathname.endsWith(".css") ||
      requestUrl.pathname.endsWith(".html");

    if (networkFirst) {
      try {
        const response = await fetch(event.request);
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        return response;
      } catch {
        return caches.match(event.request) ?? caches.match("/index.html");
      }
    }

    const cached = await caches.match(event.request);
    if (cached) return cached;

    try {
      const response = await fetch(event.request);
      if (!response || response.status !== 200 || response.type !== "basic") return response;

      const clone = response.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
      return response;
    } catch {
      return caches.match("/index.html");
    }
  })());
});