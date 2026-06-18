const CACHE_NAME = "kosci-sacoola-pwa-v8";

const STATIC_ASSETS = [
  "/",
  "/manifest.webmanifest",
  "/public/index.html",
  "/public/styles.css",
  "/public/app.js",
  "/public/icon.svg",
  "/public/icon-192.png",
  "/public/icon-512.png",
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
  if (event.request.method !== "GET") {
    return;
  }

  if (new URL(event.request.url).origin !== self.location.origin) {
    return;
  }

  event.respondWith((() => {
    const requestUrl = new URL(event.request.url);
    const networkFirst = requestUrl.pathname === "/" || requestUrl.pathname.endsWith(".js") || requestUrl.pathname.endsWith(".css") || requestUrl.pathname.endsWith(".html");

    if (networkFirst) {
      return fetch(event.request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          return response;
        })
        .catch(() => caches.match(event.request).then((cached) => cached ?? caches.match("/public/index.html")));
    }

    return caches.match(event.request).then((cached) => {
      if (cached) {
        return cached;
      }

      return fetch(event.request).then((response) => {
        if (!response || response.status !== 200 || response.type !== "basic") {
          return response;
        }

        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        return response;
      }).catch(() => caches.match("/public/index.html"));
    });
  })());
});
