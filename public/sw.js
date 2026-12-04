const CACHE_NAME = "mon-cafe-v10";

const APP_SHELL_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./dialogs.css",
  "./manifest.json",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./js/client/cafeApp.js",
  "./js/client/cafeRenderer.js",
  "./js/client/countsStore.js",
  "./js/client/iconSvg.js",
  "./js/client/iosBlurWorkaround.js",
  "./js/client/pendingQueue.js",
  "./js/client/touchZoomGuard.js",
  "./js/shared/designThemes.js",
  "./js/shared/drinkCatalog.js",
  "./js/shared/drinkPrices.js",
  "./js/shared/i18n.js",
  "./js/shared/localeCatalog.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((staleKey) => caches.delete(staleKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

async function respondWithCacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  const networkUpdate = fetch(request)
    .then((response) => {
      if (response.ok) {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => undefined);

  if (cached) {
    return cached;
  }
  const networkResponse = await networkUpdate;
  if (networkResponse) {
    return networkResponse;
  }
  if (request.mode === "navigate") {
    const fallback = await cache.match("./index.html");
    if (fallback) {
      return fallback;
    }
  }
  return new Response("Offline", { status: 503, statusText: "Offline" });
}

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") {
    return;
  }
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || url.pathname.includes("/api/")) {
    return;
  }
  event.respondWith(respondWithCacheFirst(event.request));
});
