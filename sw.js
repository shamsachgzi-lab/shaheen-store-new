/* SHAHEEN STORE — fast startup with background app refresh */
const CACHE_NAME = "shaheen-store-v27";
const APP_INDEX = new URL("./index.html", self.registration.scope);
const APP_MANIFEST = new URL("./manifest.webmanifest", self.registration.scope);
const APP_ROOT = new URL("./", self.registration.scope);

self.addEventListener("install", event => {
  // Do not download the 742 KB app during installation; activate immediately.
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const current = await caches.open(CACHE_NAME);
    const keys = await caches.keys();

    // Migrate the last working app page from the previous cache before deleting it.
    for (const key of keys) {
      if (!key.startsWith("shaheen-store-") || key === CACHE_NAME) continue;
      const previous = await caches.open(key);
      const oldPage = await previous.match(APP_INDEX.href);
      if (oldPage && !(await current.match(APP_INDEX.href))) {
        await current.put(APP_INDEX.href, oldPage);
      }
      const oldManifest = await previous.match(APP_MANIFEST.href);
      if (oldManifest && !(await current.match(APP_MANIFEST.href))) {
        await current.put(APP_MANIFEST.href, oldManifest);
      }
    }

    // Keep the migrated app in the new cache, then remove obsolete app caches.
    const latestKeys = await caches.keys();
    await Promise.all(
      latestKeys
        .filter(key => key.startsWith("shaheen-store-") && key !== CACHE_NAME)
        .map(key => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const isAppNavigation =
    request.mode === "navigate" &&
    (url.pathname === APP_ROOT.pathname || url.pathname === APP_INDEX.pathname);

  if (isAppNavigation) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const saved = await cache.match(APP_INDEX.href);

      if (saved) {
        // Show the saved app immediately; network refresh must not delay startup.
        return saved;
      }

      // First-ever visit only: no saved copy exists, so fetch the app.
      const response = await fetch(request);
      if (response && response.ok) {
        await cache.put(APP_INDEX.href, response.clone());
      }
      return response;
    })());

    // Refresh the cached HTML in the background for the next launch.
    event.waitUntil((async () => {
      try {
        const response = await fetch(new Request(APP_INDEX.href, { cache: "no-store" }));
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(APP_INDEX.href, response);
        }
      } catch (_) {
        // Keep the last saved app when the connection is weak or unavailable.
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;

    const response = await fetch(request);
    if (response && response.ok) {
      await cache.put(request, response.clone());
    }
    return response;
  })());
});
