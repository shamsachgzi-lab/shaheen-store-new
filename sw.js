/* شاهین فروشگاه — نسخه ۲۳: لومړی تازه پاڼه، که انټرنېټ نه وي خوندي پاڼه */
const CACHE_NAME = "shaheen-store-v23";
const APP_INDEX = new URL("./index.html", self.registration.scope);
const CORE_FILES = ["./index.html", "./manifest.webmanifest"];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(CORE_FILES);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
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

  if (request.mode === "navigate") {
    const appRoot = new URL("./", self.registration.scope);
    const isAppPage =
      url.pathname === appRoot.pathname ||
      url.pathname === APP_INDEX.pathname;

    if (!isAppPage) {
      event.respondWith(fetch(request));
      return;
    }

    // د اپ اصلي پاڼه لومړی له شبکې تازه اخلي؛ که شبکه نه وي، خوندي نسخه کاروي.
    event.respondWith((async () => {
      try {
        const response = await fetch(request, { cache: "no-store" });
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(APP_INDEX.href, response.clone());
        }
        return response;
      } catch (error) {
        const cache = await caches.open(CACHE_NAME);
        const savedPage = await cache.match(APP_INDEX.href);
        if (savedPage) return savedPage;
        throw error;
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;

    const response = await fetch(request);
    if (response && response.ok) {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request, response.clone());
    }
    return response;
  })());
});
